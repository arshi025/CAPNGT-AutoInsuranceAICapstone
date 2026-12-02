import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { BreakdownTable, RiskFactorList } from '../components/Breakdown'
import { Loading, Notice, PageFrame, Panel } from '../components/QuoteFrame'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { formatDate, formatMoney, formatNumber } from '../lib/format'
import { packageName } from '../lib/packages'
import { storedSummary } from '../lib/storedSummary'
import { ApiError } from '../services/apiClient'
import { duplicateQuote, getSavedQuote } from '../services/quoteService'
import type { SavedQuoteResponse } from '../types/quote'

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; quote: SavedQuoteResponse }
  | { status: 'not-found' }
  | { status: 'error' }

export function SavedQuoteDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const justSaved = (location.state as { justSaved?: boolean } | null)?.justSaved === true
  const { loadDuplicate } = useQuoteDraft()
  const quoteId = Number(id)
  const validId = Number.isInteger(quoteId) && quoteId > 0
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [duplicating, setDuplicating] = useState(false)
  const [duplicateError, setDuplicateError] = useState<string | null>(null)

  useEffect(() => {
    if (!validId) return
    let active = true
    getSavedQuote(quoteId)
      .then((quote) => active && setState({ status: 'ready', quote }))
      .catch((error: unknown) => {
        if (!active) return
        setState(
          error instanceof ApiError && error.status === 404
            ? { status: 'not-found' }
            : { status: 'error' },
        )
      })
    return () => {
      active = false
    }
  }, [quoteId, validId, attempt])

  async function handleDuplicate(quote: SavedQuoteResponse) {
    setDuplicating(true)
    setDuplicateError(null)
    try {
      const draft = await duplicateQuote(quote.id)
      const { comparisonDeductible, ...riskDetails } = draft.pricingInputs
      loadDuplicate({
        riskDetails,
        comparisonDeductible,
        selectedPackage: draft.selectedPackage,
        quoteName: draft.quoteName,
        sourceReference: quote.quoteReference,
      })
      navigate('/risk-details')
    } catch {
      setDuplicateError('The quote could not be duplicated. Try again in a moment.')
    } finally {
      setDuplicating(false)
    }
  }

  const effectiveState: LoadState = validId ? state : { status: 'not-found' }

  return (
    <PageFrame
      eyebrow="Your account · Saved quote"
      title={effectiveState.status === 'ready' ? effectiveState.quote.quoteName : 'Saved quote'}
      description="A saved quote is a snapshot: its details and prices never change. Duplicate it to explore changes at current rates."
    >
      <div className="detail-nav">
        <Link className="text-link" to="/saved-quotes">
          All saved quotes
        </Link>
      </div>

      {effectiveState.status === 'loading' && <Loading label="Loading quote…" />}

      {effectiveState.status === 'not-found' && (
        <Notice tone="error">
          This quote doesn't exist or isn't available to your account.
        </Notice>
      )}

      {effectiveState.status === 'error' && (
        <Notice
          tone="error"
          action={
            <button
              className="secondary-button"
              type="button"
              onClick={() => {
                setState({ status: 'loading' })
                setAttempt((value) => value + 1)
              }}
            >
              Try again
            </button>
          }
        >
          The quote could not be loaded.
        </Notice>
      )}

      {effectiveState.status === 'ready' && (
        <QuoteDetail
          quote={effectiveState.quote}
          justSaved={justSaved}
          duplicating={duplicating}
          duplicateError={duplicateError}
          onDuplicate={() => void handleDuplicate(effectiveState.quote)}
        />
      )}
    </PageFrame>
  )
}

function QuoteDetail({
  quote,
  justSaved,
  duplicating,
  duplicateError,
  onDuplicate,
}: {
  quote: SavedQuoteResponse
  justSaved: boolean
  duplicating: boolean
  duplicateError: string | null
  onDuplicate: () => void
}) {
  const { inputs, comparison, storedTotals, warning } = quote.snapshot
  const summary = storedSummary(quote)

  return (
    <>
      {justSaved && <Notice tone="success">Quote saved. Here is your stored snapshot.</Notice>}
      {warning && <Notice>{warning}</Notice>}
      {duplicateError && <Notice tone="error">{duplicateError}</Notice>}

      <Panel
        index="✓"
        title={quote.quoteReference}
        subtitle={`Saved ${formatDate(quote.createdAt)}`}
        badge={`Rates ${summary.rateVersion}`}
      >
        <div className="detail-grid">
          <dl className="detail-list">
            <div>
              <dt>Selected package</dt>
              <dd>{packageName(quote.selectedPackage)}</dd>
            </div>
            <div>
              <dt>Annual premium</dt>
              <dd>{formatMoney(summary.total, summary.currency)}</dd>
            </div>
            <div>
              <dt>Deductible</dt>
              <dd>
                {quote.selectedPackage === 'BASIC'
                  ? 'Not applicable'
                  : formatMoney(inputs.comparisonDeductible).replace('.00', '')}
              </dd>
            </div>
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
              <dd>{formatNumber(inputs.annualMileage)} miles</dd>
            </div>
            <div>
              <dt>Prior claims</dt>
              <dd>{inputs.priorClaims}</dd>
            </div>
          </dl>
          <div className="detail-actions">
            <button
              className="primary-button compact"
              type="button"
              onClick={onDuplicate}
              disabled={duplicating}
            >
              {duplicating ? 'Duplicating…' : 'Duplicate & edit'}
            </button>
            <p className="field-hint">
              Creates a new draft at current rates. This saved quote stays unchanged.
            </p>
          </div>
        </div>

        {comparison ? (
          <>
            <h3 className="section-title">Stored package breakdown</h3>
            <BreakdownTable
              comparison={comparison}
              selectedPackage={quote.selectedPackage}
              basePremium={null}
            />
            <div className="comparison-footer">
              <RiskFactorList comparison={comparison} />
            </div>
          </>
        ) : (
          storedTotals && (
            <>
              <h3 className="section-title">Stored totals</h3>
              <dl className="detail-list">
                <div>
                  <dt>Basic</dt>
                  <dd>{formatMoney(storedTotals.basicTotal)}</dd>
                </div>
                <div>
                  <dt>Standard</dt>
                  <dd>{formatMoney(storedTotals.standardTotal)}</dd>
                </div>
                <div>
                  <dt>Enhanced</dt>
                  <dd>{formatMoney(storedTotals.enhancedTotal)}</dd>
                </div>
              </dl>
            </>
          )
        )}
      </Panel>
    </>
  )
}
