import { Link } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { PageFrame } from '../components/PageFrame'
import { useQuoteDraft } from '../context/useQuoteDraft'

interface PreviewBoardProps {
  index: string
  title: string
  subtitle: string
  children: React.ReactNode
}

function PreviewBoard({
  index,
  title,
  subtitle,
  children,
}: PreviewBoardProps) {
  return (
    <section className="preview-board" aria-label={title}>
      <div className="preview-board-header">
        <div className="preview-board-title">
          <span className="preview-icon">{index}</span>
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
        </div>
        <span className="status-pill">Foundation preview</span>
      </div>
      <div className="preview-board-body">{children}</div>
    </section>
  )
}

function DraftNote() {
  const { riskDetails } = useQuoteDraft()
  const hasRiskDetails = riskDetails !== null

  return (
    <aside className="draft-note">
      <div className="draft-note-copy">
        <span className="draft-note-mark" aria-hidden="true" />
        <span>
          <strong>Draft state is ready.</strong>{' '}
          {hasRiskDetails
            ? 'Your risk details remain available as you move between pages.'
            : 'Shared quote details will be carried between these pages.'}
        </span>
      </div>
      <Link className="text-link" to="/risk-details">
        {hasRiskDetails ? 'Review risk details' : 'Start with risk details'}
      </Link>
    </aside>
  )
}

export function SavedQuotesPage() {
  return (
    <PageFrame
      eyebrow="Your account · Saved quotes"
      title="Good plans are worth keeping."
      description="Saved quotes will live here, ready to revisit whenever you need them."
      step={4}
    >
      <PreviewBoard
        index="04"
        title="Your saved quotes"
        subtitle="Private to your account · available whenever you return."
      >
        <div className="saved-empty">
          <span className="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-3.8L6 21V4.8Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M9 7h6M9 10.5h6"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <h3>Your saved quotes will appear here</h3>
          <p>
            Once quote saving is connected, you can revisit your coverage
            choices and stored estimates from this page.
          </p>
        </div>
      </PreviewBoard>
      <DraftNote />
    </PageFrame>
  )
}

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
