import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/apiClient'

interface FieldErrors {
  username?: string
  password?: string
}

function loginErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Username or password is incorrect.'
    if (error.status === 400) return 'Enter your username and password.'
    if (error.status === 403) return 'Your sign-in request expired. Please try again.'
    return 'The service is temporarily unavailable. Try again later.'
  }
  return "We couldn't reach the quote service. Check your connection and try again."
}

export function LoginPage() {
  const { status, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const from = (location.state as { from?: string } | null)?.from
  const destination = from && from !== '/login' ? from : '/risk-details'

  if (status === 'authenticated' && !submitting) {
    return <Navigate to={destination} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: FieldErrors = {}
    if (!username.trim()) errors.username = 'Enter your username.'
    if (!password) errors.password = 'Enter your password.'
    setFieldErrors(errors)
    setFormError(null)
    if (errors.username || errors.password) return

    setSubmitting(true)
    try {
      await signIn({ username: username.trim(), password })
      navigate(destination, { replace: true })
    } catch (error) {
      setFormError(loginErrorMessage(error))
      setPassword('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-story" aria-label="Morrow Auto">
        <Brand to="/login" />
        <div className="story-content">
          <span className="story-kicker">A calmer kind of coverage</span>
          <h1>
            Good journeys
            <br />
            start with <em>good cover.</em>
          </h1>
          <p>
            A clearer way to explore auto insurance, compare your options, and
            feel good about the road ahead.
          </p>
          <div className="story-stats" aria-label="Quote builder features">
            <span>Simple, guided steps</span>
            <span>Clear package comparisons</span>
            <span>Built around your needs</span>
          </div>
        </div>
        <div className="story-footer">A training experience · No real policies</div>
      </section>
      <section className="login-panel">
        <div className="login-card">
          <p className="eyebrow">Welcome to Morrow Auto</p>
          <h2>Sign in to your quotes.</h2>
          <p>Use one of the fictional training accounts to continue.</p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {formError && (
              <div className="form-error" role="alert">
                {formError}
              </div>
            )}

            <div className="form-field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                aria-invalid={fieldErrors.username ? true : undefined}
                aria-describedby={fieldErrors.username ? 'username-error' : undefined}
                disabled={submitting}
              />
              {fieldErrors.username && (
                <span className="field-error" id="username-error">
                  {fieldErrors.username}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                disabled={submitting}
              />
              {fieldErrors.password && (
                <span className="field-error" id="password-error">
                  {fieldErrors.password}
                </span>
              )}
            </div>

            <button className="primary-button" type="submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
              {!submitting && <span aria-hidden="true">→</span>}
            </button>
          </form>

          <div className="login-footnote">
            Training accounts only · No real policies or personal data.
          </div>
        </div>
      </section>
    </main>
  )
}
