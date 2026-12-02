import { Link } from 'react-router-dom'
import { Brand } from '../components/Brand'

export function LoginPage() {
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
          <h2>Your next step, made simple.</h2>
          <p>
            Sign-in is part of a later phase. For now, take a look around the
            quote builder foundation.
          </p>
          <div className="phase-note">
            <strong>Phase 1 · The foundations</strong>
            <p>
              Explore the shared navigation and preview the journey from your
              driving details to saved quotes.
            </p>
          </div>
          <Link className="primary-button" to="/risk-details">
            Preview the quote builder <span aria-hidden="true">→</span>
          </Link>
          <div className="login-footnote">
            This preview does not collect credentials or calculate premiums.
          </div>
        </div>
      </section>
    </main>
  )
}
