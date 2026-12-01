import type {
  DuplicateQuoteResponse,
  PricingInputs,
  PricingResponse,
  QuoteConfigResponse,
  SavedQuoteResponse,
  SaveQuoteRequest,
} from '../types/quote'
import { apiRequest } from './apiClient'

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

export function getSavedQuotes() {
  return apiRequest<SavedQuoteResponse[]>('/api/quotes')
}

export function getSavedQuote(id: number) {
  return apiRequest<SavedQuoteResponse>(`/api/quotes/${id}`)
}

export function saveQuote(request: SaveQuoteRequest) {
  return apiRequest<SavedQuoteResponse>('/api/quotes', {
    method: 'POST',
    body: JSON.stringify(request),
  })
}

export function duplicateQuote(id: number) {
  return apiRequest<DuplicateQuoteResponse>(`/api/quotes/${id}/duplicate`, {
    method: 'POST',
  })
}
