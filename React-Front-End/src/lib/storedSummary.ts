import { packagePrice } from './packages'
import type { SavedQuoteResponse } from '../types/quote'

/** Stored annual total for the quote's selected package, never recalculated. */
export function storedSummary(quote: SavedQuoteResponse) {
  const { comparison, storedTotals } = quote.snapshot
  if (comparison) {
    return {
      total: packagePrice(comparison, quote.selectedPackage).annualTotal,
      currency: comparison.currency,
      rateVersion: comparison.rateVersion,
    }
  }
  if (storedTotals) {
    const total =
      quote.selectedPackage === 'BASIC'
        ? storedTotals.basicTotal
        : quote.selectedPackage === 'STANDARD'
          ? storedTotals.standardTotal
          : storedTotals.enhancedTotal
    return { total, currency: 'USD', rateVersion: storedTotals.rateVersion }
  }
  return { total: null, currency: 'USD', rateVersion: '—' }
}
