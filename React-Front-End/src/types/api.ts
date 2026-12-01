export interface ApiErrorBody {
  message?: string
  detail?: string
  fieldErrors?: Record<string, string>
}

export interface CsrfResponse {
  token: string
}

export interface SessionCredentials {
  username: string
  password: string
}

export interface SessionResponse {
  username: string
  message: string
}

export interface CurrentSessionResponse {
  display_name: string
}

export interface LogoutResponse {
  message: string
}
