import { Link, useOutletContext } from 'react-router-dom'
import { DuplicateDraftNotice } from '../components/DuplicateDraftNotice'
import { useQuoteDraft } from '../context/useQuoteDraft'
import type { PackageCode } from '../types/quote'
import {
  formatUsd,
  getPackagePrice,
  pricingInputsMatch,
} from '../utils/pricingFormatting'
import { PageFrame } from '../components/PageFrame'
import { PricingNotice } from '../components/PricingNotice'
import type { PricingOutletContext } from '../hooks/usePricingLifecycle'

const packages: Array<{
  code: PackageCode
  name: string
  description: string
  collision: boolean
  comprehensive: boolean
}> = [
  {
    code: 'BASIC',
    name: 'Basic',
    description: 'The essential foundation for the road ahead.',
    collision: false,
    comprehensive: false,
  },
  {
    code: 'STANDARD',
    name: 'Standard',
    description: 'Liability protection plus cover for your vehicle.',
    collision: true,
    comprehensive: false,
  },
  {
    code: 'ENHANCED',
    name: 'Enhanced',
    description: 'A broader layer of protection for your vehicle.',
    collision: true,
    comprehensive: true,
  },
]

const deductibles = [500, 1000, 2000] as const

export function CoveragePage() {
  const {
    comparisonDeductible,
    pricingError,
    pricingInputs,
    pricingResponse,
    pricingStatus,
    riskDetails,
    selectedPackage,
    setComparisonDeductible,
    setSelectedPackage,
  } = useQuoteDraft()
  const { retryPricing } = useOutletContext<PricingOutletContext>()

  const currentInputs = riskDetails
    ? { ...riskDetails, comparisonDeductible }
    : null
  const hasCurrentPricing =
    pricingStatus === 'success' &&
    pricingResponse !== null &&
    pricingInputsMatch(pricingInputs, currentInputs)
  const visiblePricingStatus =
    pricingStatus === 'success' && !hasCurrentPricing ? 'loading' : pricingStatus

  const selectedPrice =
    hasCurrentPricing && pricingResponse
      ? getPackagePrice(pricingResponse, selectedPackage)
      : null

  return (
    <PageFrame
      eyebrow="Your quote · Step 02"
      title="Protection that feels right."
      description="Choose a coverage level and comparison deductible. Your selections stay with this quote as you review estimates."
      step={2}
    >
      <DuplicateDraftNotice />
      <section className="coverage-panel" aria-label="Coverage builder">
        <div className="coverage-panel-heading">
          <div>
            <p className="eyebrow">Make it yours</p>
            <h2>Choose your coverage</h2>
            <p>
              Every package includes liability. Collision and comprehensive
              build on that foundation.
            </p>
          </div>
          <span className="status-pill">Training estimate</span>
        </div>

        <div
          className="coverage-package-grid"
          role="group"
          aria-label="Coverage packages"
        >
          {packages.map((coverage) => {
            const isSelected = selectedPackage === coverage.code

            return (
              <button
                aria-pressed={isSelected}
                className={
                  isSelected
                    ? 'coverage-package-card is-selected'
                    : 'coverage-package-card'
                }
                key={coverage.code}
                onClick={() => setSelectedPackage(coverage.code)}
                type="button"
              >
                <span className="coverage-card-topline">
                  <span className="coverage-package-name">{coverage.name}</span>
                  <span className="coverage-radio" aria-hidden="true">
                    {isSelected && <span />}
                  </span>
                </span>
                <span className="coverage-package-description">
                  {coverage.description}
                </span>
                <span className="coverage-list">
                  <span>
                    <span>Liability</span>
                    <strong>Included</strong>
                  </span>
                  <span>
                    <span>Collision</span>
                    <strong>
                      {coverage.collision ? 'Included' : 'Not included'}
                    </strong>
                  </span>
                  <span>
                    <span>Comprehensive</span>
                    <strong>
                      {coverage.comprehensive ? 'Included' : 'Not included'}
                    </strong>
                  </span>
                </span>
                <span className="coverage-card-footer">
                  {isSelected ? 'Selected for this quote' : 'Select package'}
                </span>
              </button>
            )
          })}
        </div>

        <div className="deductible-section">
          <div className="deductible-copy">
            <h3>Comparison deductible</h3>
            <p>
              Applies to collision and comprehensive coverage. Basic has no
              deductible.
            </p>
          </div>
          <div
            className="deductible-options"
            role="group"
            aria-label="Comparison deductible"
          >
            {deductibles.map((deductible) => (
              <button
                aria-pressed={comparisonDeductible === deductible}
                className={
                  comparisonDeductible === deductible
                    ? 'deductible-option is-selected'
                    : 'deductible-option'
                }
                key={deductible}
                onClick={() => setComparisonDeductible(deductible)}
                type="button"
              >
                ${deductible.toLocaleString()}
              </button>
            ))}
          </div>
        </div>

        {selectedPrice && (
          <div className="coverage-estimate" role="status">
            <div>
              <span className="estimate-kicker">
                Current estimate · {packages.find(
                  (coverage) => coverage.code === selectedPackage,
                )?.name}
              </span>
              <span className="estimate-disclaimer">
                Annual training estimate · Not an insurance quote
              </span>
            </div>
            <strong>{formatUsd(selectedPrice.annualTotal)}</strong>
          </div>
        )}

        <PricingNotice
          error={pricingError}
          onRetry={retryPricing}
          status={visiblePricingStatus}
        />

        <div className="coverage-actions">
          <Link className="secondary-link" to="/risk-details">
            <span aria-hidden="true">←</span> Back to risk details
          </Link>
          <Link className="primary-button coverage-continue" to="/comparison">
            Compare packages <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
    </PageFrame>
  )
}
