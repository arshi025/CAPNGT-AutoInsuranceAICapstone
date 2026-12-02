import { useRef, useState, type FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { DuplicateDraftNotice } from '../components/DuplicateDraftNotice'
import { PageFrame } from '../components/PageFrame'
import { PricingNotice } from '../components/PricingNotice'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { ApiError } from '../services/apiClient'
import { saveQuote } from '../services/quoteService'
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

function createSaveRequestKey() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()

  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function ComparisonPage() {
  const {
    comparisonDeductible,
    fieldErrors,
    pricingError,
    pricingInputs,
    pricingResponse,
    pricingStatus,
    quoteName,
    riskDetails,
    saveRequestFingerprint,
    saveRequestKey,
    selectedPackage,
    setFieldErrors,
    setQuoteName,
    setSaveRequest,
    setSelectedPackage,
  } = useQuoteDraft()
  const { retryPricing } = useOutletContext<PricingOutletContext>()
  const [nameError, setNameError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedQuote, setSavedQuote] = useState<{
    id: number
    quoteName: string
    quoteReference: string
  } | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const saveInFlight = useRef(false)
  const saveFormRef = useRef<HTMLFormElement>(null)
  const currentInputs = riskDetails
    ? { ...riskDetails, comparisonDeductible }
    : null
  const hasCurrentPricing =
    pricingStatus === 'success' &&
    pricingResponse !== null &&
    pricingInputsMatch(pricingInputs, currentInputs)
  const visiblePricingStatus =
    pricingStatus === 'success' && !hasCurrentPricing ? 'loading' : pricingStatus
  const hasBackendFieldErrors = Object.keys(fieldErrors).length > 0

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saveInFlight.current) return

    const trimmedName = quoteName.trim()
    if (!trimmedName) {
      setNameError('Enter a name for this quote.')
      return
    }

    if (!hasCurrentPricing || !currentInputs) {
      setSaveError('Wait for a current estimate before saving this quote.')
      return
    }

    if (hasBackendFieldErrors) {
      setSaveError('Review the server validation messages before saving again.')
      return
    }

    setNameError(null)
    setSaveError(null)
    setQuoteName(trimmedName)
    setFieldErrors({})

    const payload = {
      quoteName: trimmedName,
      selectedPackage,
      pricingInputs: currentInputs,
    }
    const fingerprint = JSON.stringify(payload)
    const requestKey =
      saveRequestFingerprint === fingerprint && saveRequestKey
        ? saveRequestKey
        : createSaveRequestKey()

    if (requestKey !== saveRequestKey) {
      setSaveRequest(requestKey, fingerprint)
    }

    saveInFlight.current = true
    setIsSaving(true)
    try {
      const saved = await saveQuote({
        ...payload,
        saveRequestKey: requestKey,
      })
      setSavedQuote({
        id: saved.id,
        quoteName: saved.quoteName,
        quoteReference: saved.quoteReference,
      })
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const quoteNameError =
          error.fieldErrors.quoteName ?? error.fieldErrors.quote_name
        setNameError(quoteNameError ?? null)
        const riskErrors = Object.fromEntries(
          Object.entries(error.fieldErrors).filter(
            ([field]) => field !== 'quoteName' && field !== 'quote_name',
          ),
        )
        if (Object.keys(riskErrors).length > 0) setFieldErrors(riskErrors)
        setSaveError(error.message)
      } else {
        setSaveError(
          'Your quote could not be saved. Your draft is still here; check your connection and try again.',
        )
      }
    } finally {
      saveInFlight.current = false
      setIsSaving(false)
    }
  }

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
      <DuplicateDraftNotice />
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

        <section className="save-quote-panel" aria-labelledby="save-quote-title">
          <div className="save-quote-heading">
            <div>
              <p className="eyebrow">Keep this estimate</p>
              <h2 id="save-quote-title">Save your quote</h2>
              <p>
                We’ll save the current selection and inputs. The server returns
                the saved snapshot for your records.
              </p>
            </div>
            <span className="save-quote-selection">
              {packageDetails[selectedPackage].name} selected
            </span>
          </div>

          {!hasCurrentPricing && (
            <p className="save-quote-requirement" role="note">
              Saving becomes available when a current estimate is ready.
            </p>
          )}

          <form
            className="save-quote-form"
            noValidate
            onSubmit={handleSave}
            ref={saveFormRef}
          >
            <div className="save-quote-field">
              <label htmlFor="quote-name">Quote name</label>
              <input
                aria-describedby={nameError ? 'quote-name-error' : undefined}
                aria-invalid={Boolean(nameError)}
                autoComplete="off"
                id="quote-name"
                onChange={(event) => {
                  setQuoteName(event.currentTarget.value)
                  setNameError(null)
                  setSaveError(null)
                }}
                placeholder="e.g. Weekend road trip"
                disabled={isSaving}
                required
                type="text"
                value={quoteName}
              />
              {nameError && (
                <span className="save-quote-field-error" id="quote-name-error">
                  {nameError}
                </span>
              )}
            </div>
            <button
              className="primary-button"
              disabled={!hasCurrentPricing || hasBackendFieldErrors || isSaving}
              type="submit"
            >
              {isSaving ? 'Saving quote…' : 'Save quote'}
            </button>
          </form>

          {saveError && (
            <div className="save-quote-error" role="alert">
              <span>{saveError}</span>
              {hasCurrentPricing && !isSaving && (
                <button
                  className="text-button"
                  onClick={() => saveFormRef.current?.requestSubmit()}
                  type="button"
                >
                  Retry save
                </button>
              )}
            </div>
          )}

          {savedQuote && (
            <div className="save-quote-success" role="status">
              <div>
                <strong>{savedQuote.quoteName} is saved.</strong>
                <span>Reference {savedQuote.quoteReference}</span>
              </div>
              <Link className="text-link" to={`/saved-quotes/${savedQuote.id}`}>
                View saved quote <span aria-hidden="true">→</span>
              </Link>
            </div>
          )}
        </section>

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
