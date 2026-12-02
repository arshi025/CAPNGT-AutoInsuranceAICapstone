import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useQuoteDraft } from '../context/useQuoteDraft'

interface PageFrameProps {
  eyebrow: string
  title: string
  description: string
  step?: number
  children: ReactNode
}

export function PageFrame({ eyebrow, title, description, step, children }: PageFrameProps) {
  return (
    <>
      <div className="page-intro">
        <div className="page-intro-copy">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        {step !== undefined && (
          <div className="step-counter" aria-label={`Step ${step} of 4`}>
            <strong>0{step}</strong>
            <span>
              of 04
              <br />
              quote steps
            </span>
          </div>
        )}
      </div>
      {step !== undefined && (
        <div className="step-track" aria-hidden="true">
          {Array.from({ length: 4 }, (_, index) => (
            <span className={index < step ? 'is-complete' : undefined} key={index} />
          ))}
        </div>
      )}
      {children}
    </>
  )
}

interface PanelProps {
  index: string
  title: string
  subtitle: string
  badge?: ReactNode
  children: ReactNode
}

export function Panel({ index, title, subtitle, badge, children }: PanelProps) {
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
        {badge && <span className="status-pill">{badge}</span>}
      </div>
      <div className="preview-board-body">{children}</div>
    </section>
  )
}

export function Notice({
  tone = 'info',
  children,
  action,
}: {
  tone?: 'info' | 'error' | 'success'
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span>{children}</span>
      {action}
    </div>
  )
}

export function Loading({ label }: { label: string }) {
  return (
    <div className="inline-loading" role="status" aria-live="polite">
      <span className="auth-spinner" aria-hidden="true" />
      {label}
    </div>
  )
}

/** Shown when a step needs risk details that have not been entered yet. */
export function NeedsRiskDetails() {
  return (
    <div className="saved-empty">
      <h3>Start with your risk details</h3>
      <p>Enter the driver and vehicle details first so we can price your options.</p>
      <Link className="primary-button compact" to="/risk-details">
        Enter risk details <span aria-hidden="true">→</span>
      </Link>
    </div>
  )
}

export function DuplicateBanner() {
  const { duplicateSourceReference } = useQuoteDraft()
  if (!duplicateSourceReference) return null
  return (
    <Notice>
      Editing a copy of <strong>{duplicateSourceReference}</strong>. Prices use current rates;
      the original saved quote stays unchanged.
    </Notice>
  )
}
