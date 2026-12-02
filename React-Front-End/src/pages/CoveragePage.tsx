import { Link } from 'react-router-dom'
import { DeductiblePicker, PackagePicker } from '../components/CoverageControls'
import {
  DuplicateBanner,
  NeedsRiskDetails,
  Notice,
  PageFrame,
  Panel,
} from '../components/QuoteFrame'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { usePricing } from '../lib/usePricing'

export function CoveragePage() {
  const { riskDetails, comparisonDeductible } = useQuoteDraft()
  const pricing = usePricing(riskDetails, comparisonDeductible)

  return (
    <PageFrame
      eyebrow="Your quote · Step 02"
      title="Protection that feels right."
      description="Choose a coverage level and a deductible. Estimates update from the quote service as you go."
      step={2}
    >
      <DuplicateBanner />
      <Panel
        index="02"
        title="Choose your coverage"
        subtitle="Fictional annual training estimates · not real insurance."
        badge={pricing.data ? `Rates ${pricing.data.rateVersion}` : undefined}
      >
        {!riskDetails ? (
          <NeedsRiskDetails />
        ) : (
          <>
            {pricing.status === 'error' && (
              <Notice
                tone="error"
                action={
                  <button className="secondary-button" type="button" onClick={pricing.retry}>
                    Try again
                  </button>
                }
              >
                {pricing.error}
              </Notice>
            )}
            <DeductiblePicker />
            <PackagePicker pricing={pricing} />
            <div className="form-actions split">
              <Link className="secondary-button as-link" to="/risk-details">
                ← Risk details
              </Link>
              <Link className="primary-button compact" to="/comparison">
                Compare &amp; save <span aria-hidden="true">→</span>
              </Link>
            </div>
          </>
        )}
      </Panel>
    </PageFrame>
  )
}
