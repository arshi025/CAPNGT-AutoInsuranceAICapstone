import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loading, Notice, PageFrame, Panel } from '../components/QuoteFrame'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { formatDate, formatMoney } from '../lib/format'
import { packageName } from '../lib/packages'
import { storedSummary } from '../lib/storedSummary'
import { getSavedQuotes } from '../services/quoteService'
import type { SavedQuoteResponse } from '../types/quote'

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; quotes: SavedQuoteResponse[] }
  | { status: 'error' }

export function SavedQuotesPage() {
  const navigate = useNavigate()
  const { startNewQuote } = useQuoteDraft()
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getSavedQuotes()
      .then((quotes) => active && setState({ status: 'ready', quotes }))
      .catch(() => active && setState({ status: 'error' }))
    return () => {
      active = false
    }
  }, [attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }, [])

  function newQuote() {
    startNewQuote()
    navigate('/risk-details')
  }

  return (
    <PageFrame
      eyebrow="Your account · Saved quotes"
      title="Good plans are worth keeping."
      description="Every quote you save is kept exactly as it was priced. Open one to review it or duplicate it into a new draft."
    >
      <Panel
        index="04"
        title="Your saved quotes"
        subtitle="Private to your account · prices shown as saved."
        badge={state.status === 'ready' ? `${state.quotes.length} saved` : undefined}
      >
        <div className="list-actions">
          <button className="primary-button compact" type="button" onClick={newQuote}>
            Start a new quote <span aria-hidden="true">→</span>
          </button>
        </div>

        {state.status === 'loading' && <Loading label="Loading your saved quotes…" />}

        {state.status === 'error' && (
          <Notice
            tone="error"
            action={
              <button className="secondary-button" type="button" onClick={retry}>
                Try again
              </button>
            }
          >
            Your saved quotes could not be loaded.
          </Notice>
        )}

        {state.status === 'ready' && state.quotes.length === 0 && (
          <div className="saved-empty">
            <h3>No saved quotes yet</h3>
            <p>Price a quote and save it from the comparison step. It will appear here.</p>
          </div>
        )}

        {state.status === 'ready' && state.quotes.length > 0 && (
          <div className="table-scroll">
            <table className="quotes-table">
              <thead>
                <tr>
                  <th scope="col">Quote</th>
                  <th scope="col">Package</th>
                  <th scope="col">Annual premium</th>
                  <th scope="col">Rates</th>
                  <th scope="col">Saved</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {state.quotes.map((quote) => {
                  const summary = storedSummary(quote)
                  return (
                    <tr key={quote.id}>
                      <td>
                        <Link className="quote-name" to={`/saved-quotes/${quote.id}`}>
                          {quote.quoteName}
                        </Link>
                        <span className="quote-ref">{quote.quoteReference}</span>
                      </td>
                      <td>{packageName(quote.selectedPackage)}</td>
                      <td className="numeric">{formatMoney(summary.total, summary.currency)}</td>
                      <td>{summary.rateVersion}</td>
                      <td>{formatDate(quote.createdAt)}</td>
                      <td className="numeric">
                        <Link className="text-link" to={`/saved-quotes/${quote.id}`}>
                          Open
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </PageFrame>
  )
}
