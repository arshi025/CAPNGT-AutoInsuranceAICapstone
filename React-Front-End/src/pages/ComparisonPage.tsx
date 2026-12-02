import { Link, useOutletContext } from 'react-router-dom'
import { PageFrame } from '../components/PageFrame'
import { PricingNotice } from '../components/PricingNotice'
import { useQuoteDraft } from '../context/useQuoteDraft'
import type { PackageCode } from '../types/quote'
import type { PricingOutletContext } from '../hooks/usePricingLifecycle'
import {
  formatFactor,
  formatUsd,
  getPackagePrice,
  pricingInputsMatch,
} from '../utils/pricingFormatting'

const packageDetails: Record<
  PackageCode,
  {
    name: string
    collision: boolean
    comprehensive: boolean
  }
> = {
  BASIC: { name: 'Basic', collision: false, comprehensive: false },
  STANDARD: { name: 'Standard', collision: true, comprehensive: false },
  ENHANCED: { name: 'Enhanced', collision: true, comprehensive: true },
}

const packageOrder: PackageCode[] = ['BASIC', 'STANDARD', 'ENHANCED']

export function ComparisonPage() {
  const {
    comparisonDeductible,
    pricingError,
    pricingInputs,
    pricingResponse,
    pricingStatus,
    riskDetails,
    selectedPackage,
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

  const packages = packageOrder.map((code) => ({
    code,
    ...packageDetails[code],
    price:
      hasCurrentPricing && pricingResponse
        ? getPackagePrice(pricingResponse, code)
        : null,
  }))

  return (
    <PageFrame
      eyebrow="Your quote · Step 03"
      title="See the whole picture."
      description="Compare all three packages side by side. These annual training estimates use the same risk details and rate version."
      step={3}
    >
      <section className="comparison-panel" aria-label="Package comparison">
        <div className="comparison-heading">
          <div>
            <p className="eyebrow">Side by side</p>
            <h2>Find your balance</h2>
            <p>
              Select a package to carry your choice into the next step. Amounts
              are supplied by the pricing service.
            </p>
          </div>
          <span className="training-estimate-label">
            Fictional training estimates
          </span>
        </div>

        <PricingNotice
          error={pricingError}
          onRetry={retryPricing}
          status={visiblePricingStatus}
        />

        {hasCurrentPricing && pricingResponse && (
          <div className="comparison-meta" aria-label="Estimate details">
            <span>
              <small>Rate version</small>
              <strong>{pricingResponse.rateVersion}</strong>
            </span>
            <span>
              <small>Currency</small>
              <strong>{pricingResponse.currency}</strong>
            </span>
            <span>
              <small>Period</small>
              <strong>{pricingResponse.period}</strong>
            </span>
            <span>
              <small>Deductible</small>
              <strong>${comparisonDeductible.toLocaleString()}</strong>
            </span>
          </div>
        )}

        <div
          className="comparison-package-grid"
          role="group"
          aria-label="Select a package"
        >
          {packages.map((coverage) => {
            const isSelected = selectedPackage === coverage.code
            const price = coverage.price

            return (
              <button
                aria-pressed={isSelected}
                className={
                  isSelected
                    ? 'comparison-package is-selected'
                    : 'comparison-package'
                }
                key={coverage.code}
                onClick={() => setSelectedPackage(coverage.code)}
                type="button"
              >
                <span className="comparison-card-heading">
                  <span>
                    <strong>{coverage.name}</strong>
                    <small>
                      {coverage.collision
                        ? coverage.comprehensive
                          ? 'Liability · Collision · Comprehensive'
                          : 'Liability · Collision'
                        : 'Liability'}
                    </small>
                  </span>
                  {isSelected && (
                    <span className="selected-package-tag">Selected</span>
                  )}
                </span>
                <span className="comparison-total">
                  <small>Annual total</small>
                  <strong>{price ? formatUsd(price.annualTotal) : '—'}</strong>
                </span>
                {price ? (
                  <span className="comparison-breakdown">
                    <span>
                      <span>Liability premium</span>
                      <strong>{formatUsd(price.liability)}</strong>
                    </span>
                    <span>
                      <span>Collision add-on</span>
                      <strong>
                        {coverage.collision
                          ? formatUsd(price.collision)
                          : 'Not included'}
                      </strong>
                    </span>
                    <span>
                      <span>Comprehensive add-on</span>
                      <strong>
                        {coverage.comprehensive
                          ? formatUsd(price.comprehensive)
                          : 'Not included'}
                      </strong>
                    </span>
                    <span>
                      <span>Deductible</span>
                      <strong>
                        {coverage.code === 'BASIC' ||
                        !price.deductibleApplicable
                          ? 'Not applicable'
                          : price.deductible === null
                            ? 'Not provided'
                            : formatUsd(price.deductible)}
                      </strong>
                    </span>
                  </span>
                ) : (
                  <>
                    <span className="comparison-coverage-summary">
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
                          {coverage.comprehensive
                            ? 'Included'
                            : 'Not included'}
                        </strong>
                      </span>
                      <span>
                        <span>Deductible</span>
                        <strong>
                          {coverage.code === 'BASIC'
                            ? 'Not applicable'
                            : `$${comparisonDeductible.toLocaleString()}`}
                        </strong>
                      </span>
                    </span>
                    <span className="comparison-pending">
                      {pricingStatus === 'loading'
                        ? 'Estimate pending'
                        : 'Estimate unavailable'}
                    </span>
                  </>
                )}
              </button>
            )
          })}
        </div>

        {hasCurrentPricing && pricingResponse && (
          <>
            <section className="risk-factors" aria-label="Applied risk factors">
              <div>
                <p className="eyebrow">Behind the estimate</p>
                <h3>Risk factors</h3>
              </div>
              <dl className="risk-factor-list">
                <div>
                  <dt>Driver</dt>
                  <dd>{formatFactor(pricingResponse.riskFactors.driverFactor)}</dd>
                </div>
                <div>
                  <dt>Mileage</dt>
                  <dd>{formatFactor(pricingResponse.riskFactors.mileageFactor)}</dd>
                </div>
                <div>
                  <dt>Claims</dt>
                  <dd>{formatFactor(pricingResponse.riskFactors.claimsFactor)}</dd>
                </div>
                <div>
                  <dt>Vehicle</dt>
                  <dd>{formatFactor(pricingResponse.riskFactors.vehicleFactor)}</dd>
                </div>
              </dl>
            </section>
            <p className="comparison-disclaimer">
              Estimates are for training purposes only. Final amounts are
              provided by the pricing service and may change with current rates.
            </p>
          </>
        )}

        <div className="comparison-actions">
          <Link className="secondary-link" to="/coverage">
            <span aria-hidden="true">←</span> Back to coverage
          </Link>
          <Link className="text-link" to="/risk-details">
            Review risk details
          </Link>
        </div>
      </section>
    </PageFrame>
  )
}
