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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readInputNumber(
  inputs: Record<string, unknown>,
  camelCase: string,
  snakeCase: string,
) {
  const value = inputs[camelCase] ?? inputs[snakeCase]
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('Saved quote response contains invalid pricing inputs.')
  }
  return value
}

function isComparisonDeductible(
  value: number,
): value is ComparisonDeductible {
  return value === 500 || value === 1000 || value === 2000
}

function normalizePricingInputs(value: unknown): PricingInputs {
  if (!isRecord(value)) {
    throw new Error('Saved quote response is missing pricing inputs.')
  }

  const comparisonDeductible = readInputNumber(
    value,
    'comparisonDeductible',
    'comparison_deductible',
  )
  if (!isComparisonDeductible(comparisonDeductible)) {
    throw new Error('Saved quote response contains an invalid deductible.')
  }

  return {
    driverAge: readInputNumber(value, 'driverAge', 'driver_age'),
    vehicleAge: readInputNumber(value, 'vehicleAge', 'vehicle_age'),
    annualMileage: readInputNumber(value, 'annualMileage', 'annual_mileage'),
    priorClaims: readInputNumber(value, 'priorClaims', 'prior_claims'),
    comparisonDeductible,
  }
}

function normalizeSavedQuote(response: SavedQuoteResponse): SavedQuoteResponse {
  if (!response?.snapshot) {
    throw new Error('Saved quote response is missing its snapshot.')
  }

  return {
    ...response,
    snapshot: {
      ...response.snapshot,
      inputs: normalizePricingInputs(response.snapshot.inputs),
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

export async function getSavedQuotes(signal?: AbortSignal) {
  const quotes = await apiRequest<SavedQuoteResponse[]>('/api/quotes', {
    signal,
  })
  return quotes.map(normalizeSavedQuote)
}

export async function getSavedQuote(id: number, signal?: AbortSignal) {
  const quote = await apiRequest<SavedQuoteResponse>(`/api/quotes/${id}`, {
    signal,
  })
  return normalizeSavedQuote(quote)
}

export async function saveQuote(request: SaveQuoteRequest) {
  const quote = await apiRequest<SavedQuoteResponse>('/api/quotes', {
    method: 'POST',
    body: JSON.stringify(request),
  })
  return normalizeSavedQuote(quote)
}

export function duplicateQuote(id: number) {
  return apiRequest<DuplicateQuoteResponse>(`/api/quotes/${id}/duplicate`, {
    method: 'POST',
  })
}
