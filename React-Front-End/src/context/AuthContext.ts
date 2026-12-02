import { createContext } from 'react'
import type { SessionCredentials } from '../types/api'

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'error'

export interface AuthContextValue {
  status: AuthStatus
  displayName: string | null
  /** Asks the backend whether the session cookie is still valid. */
  verifySession: () => Promise<void>
  signIn: (credentials: SessionCredentials) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
