import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../services/apiClient'
import { comparePricing } from '../services/quoteService'
import { useQuoteDraft } from '../context/useQuoteDraft'

export interface PricingOutletContext {
  retryPricing: () => void
}

export function usePricingLifecycle(): PricingOutletContext {
  const {
    comparisonDeductible,
    pricingResponseFromDuplicate,
    riskDetails,
    setFieldErrors,
    setPricingState,
  } = useQuoteDraft()
  const [retryCount, setRetryCount] = useState(0)
  const requestId = useRef(0)

  useEffect(() => {
    const activeRequestId = ++requestId.current
    if (!riskDetails) {
      setPricingState({
        pricingResponse: null,
        pricingInputs: null,
        pricingStatus: 'idle',
        pricingError: null,
      })
      return
    }

    const controller = new AbortController()
    const inputs = {
      ...riskDetails,
      comparisonDeductible,
    }
    if (pricingResponseFromDuplicate) return

    setPricingState({
      pricingResponse: null,
      pricingInputs: inputs,
      pricingStatus: 'loading',
      pricingError: null,
    })

    void comparePricing(inputs, controller.signal)
      .then((pricingResponse) => {
        if (
          controller.signal.aborted ||
          requestId.current !== activeRequestId
        ) {
          return
        }
        setPricingState({
          pricingResponse,
          pricingInputs: inputs,
          pricingStatus: 'success',
          pricingError: null,
        })
      })
      .catch((error: unknown) => {
        if (
          controller.signal.aborted ||
          requestId.current !== activeRequestId
        ) {
          return
        }
        if (error instanceof ApiError && Object.keys(error.fieldErrors).length) {
          setFieldErrors(error.fieldErrors)
        }
        setPricingState({
          pricingResponse: null,
          pricingInputs: inputs,
          pricingStatus: 'error',
          pricingError:
            error instanceof ApiError
              ? error.message
              : 'Pricing is temporarily unavailable. Your selections are saved; try again shortly.',
        })
      })

    return () => {
      controller.abort()
      requestId.current += 1
    }
  }, [
    comparisonDeductible,
    pricingResponseFromDuplicate,
    retryCount,
    riskDetails,
    setFieldErrors,
    setPricingState,
  ])

  const retryPricing = useCallback(() => {
    setRetryCount((current) => current + 1)
  }, [])

  return { retryPricing }
}
