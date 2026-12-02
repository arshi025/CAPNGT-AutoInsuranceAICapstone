import type {
  ComparisonDeductible,
  DuplicateQuoteResponse,
  PricingInputs,
  PricingResponse,
  QuoteConfigResponse,
  SavedQuoteResponse,
  SaveQuoteRequest,
} from '../types/quote'
import { apiRequest } from './apiClient'

type RawRecord = Record<string, unknown>

/**
 * The backend stores and returns pricing inputs in snake_case (driver_age) while
 * the frontend works in camelCase. Accept either shape.
 */
function normalizeInputs(raw: unknown): PricingInputs {
  const source = (raw ?? {}) as RawRecord
  const pick = (camel: string, snake: string) =>
    Number(source[camel] ?? source[snake])
  return {
    driverAge: pick('driverAge', 'driver_age'),
    vehicleAge: pick('vehicleAge', 'vehicle_age'),
    annualMileage: pick('annualMileage', 'annual_mileage'),
    priorClaims: pick('priorClaims', 'prior_claims'),
    comparisonDeductible: pick(
      'comparisonDeductible',
      'comparison_deductible',
    ) as ComparisonDeductible,
  }
}

function normalizeSavedQuote(quote: SavedQuoteResponse): SavedQuoteResponse {
  return {
    ...quote,
    snapshot: {
      ...quote.snapshot,
      inputs: normalizeInputs(quote.snapshot?.inputs),
    },
  }
}

export function getQuoteConfig() {
  return apiRequest<QuoteConfigResponse>('/api/quote-config')
}

export function comparePricing(inputs: PricingInputs, signal?: AbortSignal) {
  return apiRequest<PricingResponse>('/api/pricing/compare', {
    method: 'POST',
    body: JSON.stringify(inputs),
    signal,
  })
}

export async function getSavedQuotes() {
  const quotes = await apiRequest<SavedQuoteResponse[]>('/api/quotes')
  return quotes.map(normalizeSavedQuote)
}

export async function getSavedQuote(id: number) {
  return normalizeSavedQuote(
    await apiRequest<SavedQuoteResponse>(`/api/quotes/${id}`),
  )
}

export async function saveQuote(request: SaveQuoteRequest) {
  return normalizeSavedQuote(
    await apiRequest<SavedQuoteResponse>('/api/quotes', {
      method: 'POST',
      body: JSON.stringify(request),
    }),
  )
}

export async function duplicateQuote(id: number) {
  const draft = await apiRequest<DuplicateQuoteResponse>(
    `/api/quotes/${id}/duplicate`,
    { method: 'POST' },
  )
  return { ...draft, pricingInputs: normalizeInputs(draft.pricingInputs) }
}
