import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageFrame } from '../components/PageFrame'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { ApiError } from '../services/apiClient'
import { duplicateQuote, getSavedQuote } from '../services/quoteService'
import type {
  PackageCode,
  PackagePrice,
  SavedQuoteResponse,
} from '../types/quote'
import {
  formatFactor,
  formatUsd,
  getPackagePrice,
} from '../utils/pricingFormatting'
import {
  formatSavedQuoteDate,
  getSavedQuoteRateVersion,
  getSavedQuoteTotal,
  packageNames,
} from '../utils/savedQuoteFormatting'

type QuoteLoadState =
  | { status: 'loading' }
  | { status: 'success'; quote: SavedQuoteResponse }
  | { status: 'error'; message: string; requestId?: number }

const packageCodes: PackageCode[] = ['BASIC', 'STANDARD', 'ENHANCED']

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) return error.message
  return fallback
}

function SavedPackageCard({
  code,
  price,
  isSelected,
}: {
  code: PackageCode
  price: PackagePrice
  isSelected: boolean
}) {
  const includesCollision = code !== 'BASIC'
  const includesComprehensive = code === 'ENHANCED'

  return (
    <article className="saved-package-card">
      <div className="saved-package-heading">
        <div>
          <h3>{packageNames[code]}</h3>
          <p>Annual total</p>
        </div>
        {isSelected && <span className="saved-package-selected">Selected</span>}
      </div>
      <strong className="saved-package-total">{formatUsd(price.annualTotal)}</strong>
      <dl className="saved-package-breakdown">
        <div>
          <dt>Liability premium</dt>
          <dd>{formatUsd(price.liability)}</dd>
        </div>
        <div>
          <dt>Collision add-on</dt>
          <dd>
            {includesCollision ? formatUsd(price.collision) : 'Not included'}
          </dd>
        </div>
        <div>
          <dt>Comprehensive add-on</dt>
          <dd>
            {includesComprehensive
              ? formatUsd(price.comprehensive)
              : 'Not included'}
          </dd>
        </div>
        <div>
          <dt>Deductible</dt>
          <dd>
            {!price.deductibleApplicable
              ? 'Not applicable'
              : price.deductible === null
                ? 'Not provided'
                : formatUsd(price.deductible)}
          </dd>
        </div>
      </dl>
    </article>
  )
}

function StoredTotalCard({
  code,
  total,
  isSelected,
}: {
  code: PackageCode
  total: number | null
  isSelected: boolean
}) {
  return (
    <article className="saved-package-card saved-total-card">
      <div className="saved-package-heading">
        <div>
          <h3>{packageNames[code]}</h3>
          <p>Stored annual total</p>
        </div>
        {isSelected && <span className="saved-package-selected">Selected</span>}
      </div>
      <strong className="saved-package-total">
        {total === null ? 'Unavailable' : formatUsd(total)}
      </strong>
    </article>
  )
}

function SavedQuoteSnapshot({
  quote,
}: {
  quote: SavedQuoteResponse
}) {
  const { snapshot } = quote
  const { inputs, comparison, storedTotals } = snapshot
  const rateVersion = getSavedQuoteRateVersion(quote)

  return (
    <div className="saved-quote-detail-content">
      <section className="saved-snapshot-panel" aria-label="Saved quote details">
        <div className="saved-snapshot-heading">
          <div>
            <p className="eyebrow">Saved snapshot</p>
            <h2>{quote.quoteName}</h2>
            <p>
              Reference <strong>{quote.quoteReference}</strong>
            </p>
          </div>
          <span className="saved-snapshot-badge">
            Saved {formatSavedQuoteDate(quote.createdAt)}
          </span>
        </div>

        <dl className="saved-inputs-grid">
          <div>
            <dt>Driver age</dt>
            <dd>{inputs.driverAge} years</dd>
          </div>
          <div>
            <dt>Vehicle age</dt>
            <dd>{inputs.vehicleAge} years</dd>
          </div>
          <div>
            <dt>Annual mileage</dt>
            <dd>{inputs.annualMileage.toLocaleString()} miles</dd>
          </div>
          <div>
            <dt>Prior claims</dt>
            <dd>{inputs.priorClaims}</dd>
          </div>
          <div>
            <dt>Selected package</dt>
            <dd>{packageNames[quote.selectedPackage]}</dd>
          </div>
          <div>
            <dt>Comparison deductible</dt>
            <dd>${inputs.comparisonDeductible.toLocaleString()}</dd>
          </div>
          <div>
            <dt>Rate version</dt>
            <dd>{rateVersion ?? 'Unavailable'}</dd>
          </div>
        </dl>
      </section>

      <section className="saved-pricing-panel" aria-label="Saved pricing">
        <div className="saved-pricing-heading">
          <div>
            <p className="eyebrow">As saved</p>
            <h2>Original estimate</h2>
          </div>
          {comparison && (
            <div className="saved-pricing-meta">
              <span>{comparison.currency}</span>
              <span>{comparison.period}</span>
              <span>Rate {comparison.rateVersion}</span>
            </div>
          )}
        </div>

        {snapshot.warning && (
          <p className="saved-snapshot-warning" role="note">
            {snapshot.warning}
          </p>
        )}

        {comparison ? (
          <>
            <div className="saved-package-grid">
              {packageCodes.map((code) => (
                <SavedPackageCard
                  code={code}
                  isSelected={quote.selectedPackage === code}
                  key={code}
                  price={getPackagePrice(comparison, code)}
                />
              ))}
            </div>
            <section className="saved-risk-factors" aria-label="Stored risk factors">
              <div>
                <p className="eyebrow">Stored with this estimate</p>
                <h3>Risk factors</h3>
              </div>
              <dl>
                <div>
                  <dt>Driver</dt>
                  <dd>{formatFactor(comparison.riskFactors.driverFactor)}</dd>
                </div>
                <div>
                  <dt>Mileage</dt>
                  <dd>{formatFactor(comparison.riskFactors.mileageFactor)}</dd>
                </div>
                <div>
                  <dt>Claims</dt>
                  <dd>{formatFactor(comparison.riskFactors.claimsFactor)}</dd>
                </div>
                <div>
                  <dt>Vehicle</dt>
                  <dd>{formatFactor(comparison.riskFactors.vehicleFactor)}</dd>
                </div>
              </dl>
            </section>
          </>
        ) : storedTotals ? (
          <>
            <p className="saved-history-note" role="note">
              Detailed package breakdowns are unavailable for this historical
              snapshot. These stored totals are shown as received; no prices
              have been recalculated.
            </p>
            <div className="saved-package-grid">
              {packageCodes.map((code) => (
                <StoredTotalCard
                  code={code}
                  isSelected={quote.selectedPackage === code}
                  key={code}
                  total={getSavedQuoteTotal(quote, code)}
                />
              ))}
            </div>
          </>
        ) : (
          <p className="saved-history-note" role="note">
            Pricing details are unavailable in this saved snapshot. No prices
            have been recalculated.
          </p>
        )}
      </section>
    </div>
  )
}

export function SavedQuoteDetailsPage() {
  const { quoteId } = useParams()
  const navigate = useNavigate()
  const { setDraftFromDuplicate } = useQuoteDraft()
  const [retryCount, setRetryCount] = useState(0)
  const [duplicateError, setDuplicateError] = useState<string | null>(null)
  const [isDuplicating, setIsDuplicating] = useState(false)
  const duplicateInFlight = useRef(false)
  const [state, setState] = useState<QuoteLoadState>({ status: 'loading' })
  const parsedId = Number(quoteId)
  const validId =
    quoteId !== undefined &&
    /^\d+$/.test(quoteId) &&
    Number.isSafeInteger(parsedId) &&
    parsedId > 0

  useEffect(() => {
    if (!validId) return

    const controller = new AbortController()
    let active = true

    void getSavedQuote(parsedId, controller.signal)
      .then((quote) => {
        if (active) setState({ status: 'success', quote })
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setState({
            status: 'error',
            requestId: parsedId,
            message: getErrorMessage(
              error,
              'This saved quote could not be loaded. Check your connection and try again.',
            ),
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [parsedId, retryCount, validId])

  const visibleState: QuoteLoadState = !validId
    ? {
        status: 'error',
        message: 'This saved quote reference is not valid.',
      }
    : state.status === 'success' && state.quote.id !== parsedId
      ? { status: 'loading' }
      : state.status === 'error' && state.requestId !== parsedId
        ? { status: 'loading' }
        : state

  function retryLoading() {
    if (!validId) return
    setState({ status: 'loading' })
    setRetryCount((current) => current + 1)
  }

  async function handleDuplicate() {
    if (
      state.status !== 'success' ||
      state.quote.id !== parsedId ||
      duplicateInFlight.current
    ) {
      return
    }

    duplicateInFlight.current = true
    setIsDuplicating(true)
    setDuplicateError(null)
    try {
      const duplicate = await duplicateQuote(state.quote.id)
      setDraftFromDuplicate(duplicate, state.quote.quoteReference)
      navigate('/risk-details')
    } catch (error: unknown) {
      setDuplicateError(
        getErrorMessage(
          error,
          'We couldn’t create an editable copy. The saved quote is unchanged.',
        ),
      )
    } finally {
      duplicateInFlight.current = false
      setIsDuplicating(false)
    }
  }

  return (
    <PageFrame
      eyebrow="Your account · Saved snapshot"
      title="A clear view of what you saved."
      description="This record is read-only. Its original inputs and estimates stay exactly as they were saved."
      step={4}
    >
      {visibleState.status === 'loading' && (
        <div className="saved-quotes-status" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          Loading saved quote…
        </div>
      )}

      {visibleState.status === 'error' && (
        <div className="saved-quotes-error" role="alert">
          <div>
            <strong>We couldn’t open this saved quote.</strong>
            <p>{visibleState.message}</p>
          </div>
          <button
            className="secondary-button"
            disabled={!validId}
            onClick={retryLoading}
            type="button"
          >
            Try again
          </button>
        </div>
      )}

      {visibleState.status === 'success' && (
        <>
          <SavedQuoteSnapshot quote={visibleState.quote} />
          {duplicateError && (
            <div className="saved-quotes-error duplicate-error" role="alert">
              <div>
                <strong>We couldn’t create an editable copy.</strong>
                <p>{duplicateError}</p>
              </div>
              <button
                className="secondary-button"
                disabled={isDuplicating}
                onClick={() => void handleDuplicate()}
                type="button"
              >
                Try again
              </button>
            </div>
          )}
          <div className="saved-detail-actions">
            <Link className="secondary-link" to="/saved-quotes">
              <span aria-hidden="true">←</span> Back to saved quotes
            </Link>
            <button
              className="primary-button"
              disabled={isDuplicating}
              onClick={() => void handleDuplicate()}
              type="button"
            >
              {isDuplicating ? 'Preparing your copy…' : 'Duplicate & edit'}
              {!isDuplicating && <span aria-hidden="true"> →</span>}
            </button>
          </div>
        </>
      )}
    </PageFrame>
  )
}
