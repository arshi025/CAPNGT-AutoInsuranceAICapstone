import type { ApiErrorBody, CsrfResponse } from '../types/api'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ??
  'http://localhost:8080'

let csrfToken: string | null = null

/** Fired when an authenticated request comes back 401 (missing or expired session). */
export const UNAUTHORIZED_EVENT = 'api:unauthorized'

/** Forget the cached CSRF token so the next write fetches a fresh one. */
export function clearCsrfToken() {
  csrfToken = null
}

const safeErrorMessages: Record<number, string> = {
  400: 'The request could not be completed. Check the information and try again.',
  401: 'Your session has expired. Sign in again to continue.',
  403: 'This request is not permitted.',
  404: 'The requested information could not be found.',
  409: 'This request conflicts with an existing update.',
}

export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors: Record<string, string>

  constructor(status: number, body: ApiErrorBody = {}) {
    super(
      safeErrorMessages[status] ??
        (status >= 500
          ? 'The service is temporarily unavailable. Try again later.'
          : 'The request could not be completed.'),
    )
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = body.fieldErrors ?? {}
  }
}

async function getCsrfToken() {
  if (csrfToken) return csrfToken

  const response = await fetch(`${API_BASE_URL}/api/csrf`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })

  if (!response.ok) {
    let body: ApiErrorBody = {}
    if (response.headers.get('content-type')?.includes('application/json')) {
      body = (await response.json()) as ApiErrorBody
    }
    throw new ApiError(response.status, body)
  }

  const result = (await response.json()) as CsrfResponse
  csrfToken = result.token
  return csrfToken
}

interface ApiRequestOptions extends RequestInit {
  body?: BodyInit | null
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase()
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    headers.set('X-XSRF-TOKEN', await getCsrfToken())
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  })

  if (response.status === 204) {
    return undefined as T
  }

  const payload = (await response.json()) as unknown
  if (!response.ok) {
    if (response.status === 403) csrfToken = null
    const isSignIn = path === '/api/session' && method === 'POST'
    if (response.status === 401 && !isSignIn) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    throw new ApiError(response.status, payload as ApiErrorBody)
  }

  return payload as T
}
