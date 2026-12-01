import type {
  CurrentSessionResponse,
  LogoutResponse,
  SessionCredentials,
  SessionResponse,
} from '../types/api'
import { apiRequest } from './apiClient'

export function getCurrentSession() {
  return apiRequest<CurrentSessionResponse>('/api/session')
}

export function createSession(credentials: SessionCredentials) {
  return apiRequest<SessionResponse>('/api/session', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export function deleteSession() {
  return apiRequest<LogoutResponse>('/api/session', { method: 'DELETE' })
}
