import type { PricingStatus } from '../context/QuoteDraftContext'

interface PricingNoticeProps {
  status: PricingStatus
  error: string | null
  onRetry: () => void
}

export function PricingNotice({
  status,
  error,
  onRetry,
}: PricingNoticeProps) {
  if (status === 'success') return null

  if (status === 'error') {
    return (
      <div className="pricing-notice pricing-notice-error" role="alert">
        <div>
          <strong>We couldn’t load your estimates.</strong>
          <p>{error ?? 'Please try again.'}</p>
        </div>
        <button className="secondary-button" onClick={onRetry} type="button">
          Try again
        </button>
      </div>
    )
  }

  return (
    <div
      className="pricing-notice pricing-notice-loading"
      role="status"
      aria-live="polite"
    >
      <span className="loading-spinner" aria-hidden="true" />
      <span>
        {status === 'loading'
          ? 'Getting your latest estimates…'
          : 'Preparing your estimate request…'}
      </span>
    </div>
  )
}
