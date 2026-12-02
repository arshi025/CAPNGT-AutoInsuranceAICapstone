import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError, clearCsrfToken, UNAUTHORIZED_EVENT } from '../services/apiClient'
import {
  createSession,
  deleteSession,
  getCurrentSession,
} from '../services/sessionService'
import type { SessionCredentials } from '../types/api'
import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext'
import { useQuoteDraft } from './useQuoteDraft'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const { resetDraft } = useQuoteDraft()
  // resetDraft changes identity with every draft edit; keep a stable reference so
  // session checks don't re-run whenever the draft changes.
  const resetDraftRef = useRef(resetDraft)
  useEffect(() => {
    resetDraftRef.current = resetDraft
  }, [resetDraft])
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [displayName, setDisplayName] = useState<string | null>(null)

  const markSignedOut = useCallback(() => {
    setStatus('unauthenticated')
    setDisplayName(null)
    resetDraftRef.current()
  }, [])

  const verifySession = useCallback(async () => {
    try {
      const session = await getCurrentSession()
      setDisplayName(session.display_name)
      setStatus('authenticated')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        markSignedOut()
      } else {
        setStatus('error')
      }
    }
  }, [markSignedOut])

  const signIn = useCallback(
    async (credentials: SessionCredentials) => {
      await createSession(credentials)
      // Start every sign-in with a clean draft so nothing leaks between customers.
      resetDraftRef.current()
      clearCsrfToken()
      const session = await getCurrentSession()
      setDisplayName(session.display_name)
      setStatus('authenticated')
    },
    [],
  )

  const signOut = useCallback(async () => {
    try {
      await deleteSession()
    } catch (error) {
      // An already-expired session is effectively signed out.
      if (!(error instanceof ApiError && error.status === 401)) {
        throw error
      }
    }
    clearCsrfToken()
    markSignedOut()
  }, [markSignedOut])

  useEffect(() => {
    // State is only set after the async session request resolves (external sync).
    // oxlint-disable-next-line react/set-state-in-effect
    void verifySession()
  }, [verifySession])

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, markSignedOut)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, markSignedOut)
  }, [markSignedOut])

  const value = useMemo<AuthContextValue>(
    () => ({ status, displayName, verifySession, signIn, signOut }),
    [status, displayName, verifySession, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
