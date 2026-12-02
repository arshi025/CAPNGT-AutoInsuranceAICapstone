import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

/** Verifies the backend session before rendering any protected page. */
export function RequireAuth() {
  const { status, verifySession } = useAuth()
  const location = useLocation()

  // Re-check on every protected navigation so a removed or expired cookie is caught.
  useEffect(() => {
    void verifySession()
  }, [location.pathname, verifySession])

  if (status === 'checking') {
    return (
      <div className="auth-status" role="status" aria-live="polite">
        <span className="auth-spinner" aria-hidden="true" />
        Checking your session…
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="auth-status" role="alert">
        <p>We couldn't reach the quote service. Check your connection and try again.</p>
        <button className="secondary-button" type="button" onClick={() => void verifySession()}>
          Try again
        </button>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
