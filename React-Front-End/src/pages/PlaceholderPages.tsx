import { Link } from 'react-router-dom'
import { Brand } from '../components/Brand'
import { useQuoteDraft } from '../context/useQuoteDraft'

interface PageFrameProps {
  eyebrow: string
  title: string
  description: string
  step: number
  children: React.ReactNode
}

function PageFrame({
  eyebrow,
  title,
  description,
  step,
  children,
}: PageFrameProps) {
  return (
    <>
      <div className="page-intro">
        <div className="page-intro-copy">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <div className="step-counter" aria-label={`Step ${step} of 4`}>
          <strong>0{step}</strong>
          <span>
            of 04
            <br />
            quote steps
          </span>
        </div>
      </div>
      <div className="step-track" aria-label={`Step ${step} of 4`}>
        {Array.from({ length: 4 }, (_, index) => (
          <span
            className={index < step ? 'is-complete' : undefined}
            key={index}
          />
        ))}
      </div>
      {children}
    </>
  )
}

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

function PreviewField({ label, unit }: { label: string; unit: string }) {
  return (
    <div className="preview-field">
      <span className="preview-field-label">{label}</span>
      <div className="preview-field-value">
        <span>Enter {label.toLowerCase()}</span>
        <span>{unit}</span>
      </div>
    </div>
  )
}

export function RiskDetailsPage() {
  return (
    <PageFrame
      eyebrow="Your quote · Step 01"
      title="A few details, a clearer picture."
      description="Tell us a little about the driver and vehicle. These details will help shape your quote options."
      step={1}
    >
      <PreviewBoard
        index="01"
        title="Driver & vehicle"
        subtitle="Your information stays in this draft while you explore."
      >
        <div className="preview-section-heading">
          <h3>About your driving profile</h3>
          <span>Fields will be completed in a later phase</span>
        </div>
        <div className="field-preview-grid">
          <PreviewField label="Driver age" unit="years" />
          <PreviewField label="Vehicle age" unit="years" />
          <PreviewField label="Annual mileage" unit="miles / year" />
          <PreviewField label="Prior claims" unit="past 3 years" />
        </div>
      </PreviewBoard>
      <DraftNote />
    </PageFrame>
  )
}

export function CoveragePage() {
  const packages = [
    { name: 'Basic', description: 'Everyday essentials', included: ['Liability'] },
    {
      name: 'Standard',
      description: 'A little more peace of mind',
      included: ['Liability', 'Collision'],
      featured: true,
    },
    {
      name: 'Enhanced',
      description: 'Broader protection, one place',
      included: ['Liability', 'Collision', 'Comprehensive'],
    },
  ]

  return (
    <PageFrame
      eyebrow="Your quote · Step 02"
      title="Protection that feels right."
      description="Explore three straightforward coverage levels and choose the protection that fits your plans."
      step={2}
    >
      <PreviewBoard
        index="02"
        title="Choose your coverage"
        subtitle="Coverage options are previews in this phase."
      >
        <div className="preview-section-heading">
          <h3>Compare coverage at a glance</h3>
          <span>Deductibles apply to collision and comprehensive</span>
        </div>
        <div className="package-preview-grid">
          {packages.map((coverage) => (
            <article
              className={
                coverage.featured
                  ? 'package-preview is-featured'
                  : 'package-preview'
              }
              key={coverage.name}
            >
              {coverage.featured && (
                <span className="featured-tag">Popular choice</span>
              )}
              <h3>{coverage.name}</h3>
              <p>{coverage.description}</p>
              <div className="coverage-tags">
                {coverage.included.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </PreviewBoard>
      <DraftNote />
    </PageFrame>
  )
}

export function ComparisonPage() {
  const { selectedPackage } = useQuoteDraft()
  const packages = [
    { code: 'BASIC', name: 'Basic', detail: 'Liability' },
    { code: 'STANDARD', name: 'Standard', detail: 'Liability + collision' },
    { code: 'ENHANCED', name: 'Enhanced', detail: 'Full package' },
  ]

  return (
    <PageFrame
      eyebrow="Your quote · Step 03"
      title="See the whole picture."
      description="Review annual training estimates side by side, with the details behind each package."
      step={3}
    >
      <PreviewBoard
        index="03"
        title="Package comparison"
        subtitle="Estimates come from the quote service, not this page."
      >
        <div className="preview-section-heading">
          <h3>Annual estimates</h3>
          <span>Illustrative layout · prices not connected yet</span>
        </div>
        <div className="estimate-preview-grid">
          {packages.map((coverage) => (
            <article
              className={
                coverage.code === selectedPackage
                  ? 'estimate-preview is-selected'
                  : 'estimate-preview'
              }
              key={coverage.code}
            >
              {coverage.code === selectedPackage && (
                <span className="featured-tag">Selected</span>
              )}
              <h3>{coverage.name}</h3>
              <p>{coverage.detail}</p>
              <div className="estimate-value">— — —</div>
            </article>
          ))}
        </div>
      </PreviewBoard>
      <DraftNote />
    </PageFrame>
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
