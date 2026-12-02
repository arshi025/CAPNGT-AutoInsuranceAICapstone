import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageFrame } from '../components/PageFrame'
import { useQuoteDraft } from '../context/useQuoteDraft'
import { ApiError } from '../services/apiClient'
import { getSavedQuotes } from '../services/quoteService'
import type { SavedQuoteResponse } from '../types/quote'
import { formatUsd } from '../utils/pricingFormatting'
import {
  formatSavedQuoteDate,
  getSavedQuoteRateVersion,
  getSavedQuoteTotal,
  packageNames,
} from '../utils/savedQuoteFormatting'

type SavedQuotesState =
  | { status: 'loading' }
  | { status: 'success'; quotes: SavedQuoteResponse[] }
  | { status: 'error'; message: string }

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message
  return 'Saved quotes could not be loaded. Check your connection and try again.'
}

function SavedQuoteCard({ quote }: { quote: SavedQuoteResponse }) {
  const total = getSavedQuoteTotal(quote, quote.selectedPackage)
  const rateVersion = getSavedQuoteRateVersion(quote)

  return (
    <Link
      className="saved-quote-card"
      to={`/saved-quotes/${quote.id}`}
      aria-label={`View ${quote.quoteName}, reference ${quote.quoteReference}`}
    >
      <div className="saved-quote-card-top">
        <span className="saved-quote-reference">{quote.quoteReference}</span>
        <span className="saved-quote-package">
          {packageNames[quote.selectedPackage]}
        </span>
      </div>
      <div className="saved-quote-card-main">
        <div>
          <h2>{quote.quoteName}</h2>
          <p>
            Saved {formatSavedQuoteDate(quote.createdAt)}
          </p>
        </div>
        <div className="saved-quote-amount">
          <small>Annual premium</small>
          <strong>{total === null ? 'Unavailable' : formatUsd(total)}</strong>
        </div>
      </div>
      <div className="saved-quote-card-footer">
        <span>
          Rate version <strong>{rateVersion ?? 'Unavailable'}</strong>
        </span>
        <span className="saved-quote-open">
          View snapshot <span aria-hidden="true">→</span>
        </span>
      </div>
    </Link>
  )
}

export function SavedQuotesPage() {
  const navigate = useNavigate()
  const { startNewQuote } = useQuoteDraft()
  const [retryCount, setRetryCount] = useState(0)
  const [state, setState] = useState<SavedQuotesState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    void getSavedQuotes(controller.signal)
      .then((quotes) => {
        if (active) setState({ status: 'success', quotes })
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setState({ status: 'error', message: getLoadErrorMessage(error) })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [retryCount])

  function handleNewQuote() {
    startNewQuote()
    navigate('/risk-details')
  }

  function retryLoading() {
    setState({ status: 'loading' })
    setRetryCount((current) => current + 1)
  }

  return (
    <PageFrame
      eyebrow="Your account · Saved quotes"
      title="Good plans are worth keeping."
      description="Revisit the exact estimates you saved, or start a fresh quote whenever you’re ready."
      step={4}
    >
      <section className="saved-quotes-panel" aria-label="Saved quotes">
        <div className="saved-quotes-heading">
          <div>
            <p className="eyebrow">Your quote library</p>
            <h2>Saved snapshots</h2>
            <p>Each quote keeps the coverage and rates from the day it was saved.</p>
          </div>
          <button
            className="primary-button"
            onClick={handleNewQuote}
            type="button"
          >
            Start a new quote <span aria-hidden="true">→</span>
          </button>
        </div>

        {state.status === 'loading' && (
          <div className="saved-quotes-status" role="status">
            <span className="loading-spinner" aria-hidden="true" />
            Loading your saved quotes…
          </div>
        )}

        {state.status === 'error' && (
          <div className="saved-quotes-error" role="alert">
            <div>
              <strong>We couldn’t load your saved quotes.</strong>
              <p>{state.message}</p>
            </div>
            <button
              className="secondary-button"
              onClick={retryLoading}
              type="button"
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'success' && state.quotes.length === 0 && (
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
            <h3>Your quote library is ready</h3>
            <p>
              Saved quotes will appear here with their original coverage and
              estimates. Start a quote to create your first snapshot.
            </p>
            <button
              className="secondary-button"
              onClick={handleNewQuote}
              type="button"
            >
              Start a new quote
            </button>
          </div>
        )}

        {state.status === 'success' && state.quotes.length > 0 && (
          <div className="saved-quote-list">
            {state.quotes.map((quote) => (
              <SavedQuoteCard key={quote.id} quote={quote} />
            ))}
          </div>
        )}
      </section>
    </PageFrame>
  )
}
