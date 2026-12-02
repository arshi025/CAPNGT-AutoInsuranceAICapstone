import { useEffect, useState } from 'react'
import { ApiError } from '../services/apiClient'
import { comparePricing } from '../services/quoteService'
import type {
  ComparisonDeductible,
  PricingInputs,
  PricingResponse,
  RiskInputs,
} from '../types/quote'

export type PricingStatus = 'idle' | 'loading' | 'ready' | 'error'

interface PricingResult {
  key: string
  data?: PricingResponse
  error?: string
  fieldErrors?: Record<string, string>
}

export interface PricingState {
  status: PricingStatus
  /** Only set when the response belongs to the current inputs. */
  data: PricingResponse | null
  inputs: PricingInputs | null
  error: string | null
  fieldErrors: Record<string, string>
  retry: () => void
}

export function pricingErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 400) return 'Some risk details are not valid. Review them and try again.'
    if (error.status === 401) return 'Your session has expired. Sign in again to continue.'
    return 'Prices could not be calculated right now. Try again in a moment.'
  }
  return "We couldn't reach the quote service. Check your connection and try again."
}

/**
 * Fetches the three-package comparison for the current draft. A response is only
 * used while it still matches the inputs that produced it, so stale prices can
 * never be shown or saved after the inputs or deductible change.
 */
export function usePricing(
  riskDetails: RiskInputs | null,
  comparisonDeductible: ComparisonDeductible,
): PricingState {
  const inputs: PricingInputs | null = riskDetails
    ? { ...riskDetails, comparisonDeductible }
    : null
  const key = inputs ? JSON.stringify(inputs) : null
  const [result, setResult] = useState<PricingResult | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    comparePricing(JSON.parse(key) as PricingInputs, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ key, data })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          key,
          error: pricingErrorMessage(error),
          fieldErrors: error instanceof ApiError ? error.fieldErrors : {},
        })
      })
    return () => controller.abort()
  }, [key, attempt])

  const current = result && result.key === key ? result : null
  const status: PricingStatus = !key
    ? 'idle'
    : !current
      ? 'loading'
      : current.data
        ? 'ready'
        : 'error'

  return {
    status,
    data: current?.data ?? null,
    inputs,
    error: current?.error ?? null,
    fieldErrors: current?.fieldErrors ?? {},
    retry: () => {
      setResult(null)
      setAttempt((value) => value + 1)
    },
  }
}
