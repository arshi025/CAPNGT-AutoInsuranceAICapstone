import type {
  PackageCode,
  SavedQuoteResponse,
} from '../types/quote'
import { getPackagePrice } from './pricingFormatting'

export const packageNames: Record<PackageCode, string> = {
  BASIC: 'Basic',
  STANDARD: 'Standard',
  ENHANCED: 'Enhanced',
}

export function getSavedQuoteTotal(
  quote: SavedQuoteResponse,
  packageCode: PackageCode,
): number | null {
  const comparison = quote.snapshot.comparison
  if (comparison) {
    return getPackagePrice(comparison, packageCode).annualTotal
  }

  const storedTotals = quote.snapshot.storedTotals
  if (!storedTotals) return null

  switch (packageCode) {
    case 'BASIC':
      return storedTotals.basicTotal
    case 'STANDARD':
      return storedTotals.standardTotal
    case 'ENHANCED':
      return storedTotals.enhancedTotal
  }
}

export function getSavedQuoteRateVersion(quote: SavedQuoteResponse) {
  return (
    quote.snapshot.comparison?.rateVersion ??
    quote.snapshot.storedTotals?.rateVersion ??
    null
  )
}

export function formatSavedQuoteDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}
