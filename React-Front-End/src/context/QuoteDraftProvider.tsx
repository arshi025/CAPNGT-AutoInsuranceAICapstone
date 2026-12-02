import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { DuplicateQuoteResponse } from '../types/quote'
import {
  initialDraft,
  initialPricingState,
  QuoteDraftContext,
  type QuoteDraftContextValue,
  type PricingState,
  type QuoteDraftState,
} from './QuoteDraftContext'

interface QuoteDraftProviderProps {
  children: ReactNode
}

export function QuoteDraftProvider({ children }: QuoteDraftProviderProps) {
  const [draft, setDraft] = useState<QuoteDraftState>(initialDraft)
  const setRiskDetails = useCallback((riskDetails: QuoteDraftState['riskDetails']) => {
    setDraft((current) => {
      if (current.riskDetails === riskDetails) return current
      return {
        ...current,
        riskDetails,
        ...initialPricingState,
        pricingResponseFromDuplicate: false,
      }
    })
  }, [])
  const setRiskFormValues = useCallback(
    (riskFormValues: QuoteDraftState['riskFormValues']) =>
      setDraft((current) => ({ ...current, riskFormValues })),
    [],
  )
  const setSelectedPackage = useCallback(
    (selectedPackage: QuoteDraftState['selectedPackage']) =>
      setDraft((current) => ({ ...current, selectedPackage })),
    [],
  )
  const setComparisonDeductible = useCallback(
    (comparisonDeductible: QuoteDraftState['comparisonDeductible']) => {
      setDraft((current) => {
        if (current.comparisonDeductible === comparisonDeductible) {
          return current
        }
        return {
          ...current,
          comparisonDeductible,
          ...initialPricingState,
          pricingResponseFromDuplicate: false,
        }
      })
    },
    [],
  )
  const setPricingState = useCallback((pricingState: PricingState) => {
    setDraft((current) => ({ ...current, ...pricingState }))
  }, [])
  const setFieldErrors = useCallback(
    (fieldErrors: Record<string, string>) =>
      setDraft((current) => ({ ...current, fieldErrors })),
    [],
  )
  const setDuplicateSourceReference = useCallback(
    (duplicateSourceReference: string | null) =>
      setDraft((current) => ({ ...current, duplicateSourceReference })),
    [],
  )
  const setQuoteName = useCallback(
    (quoteName: string) =>
      setDraft((current) => ({ ...current, quoteName })),
    [],
  )
  const setSaveRequest = useCallback(
    (saveRequestKey: string, saveRequestFingerprint: string) =>
      setDraft((current) => ({
        ...current,
        saveRequestKey,
        saveRequestFingerprint,
      })),
    [],
  )
  const setDraftFromDuplicate = useCallback(
    (
      duplicate: DuplicateQuoteResponse,
      sourceReference: string,
    ) => {
      const { pricingInputs } = duplicate
      setDraft((current) => ({
        ...current,
        riskDetails: {
          driverAge: pricingInputs.driverAge,
          vehicleAge: pricingInputs.vehicleAge,
          annualMileage: pricingInputs.annualMileage,
          priorClaims: pricingInputs.priorClaims,
        },
        riskFormValues: {
          driverAge: String(pricingInputs.driverAge),
          vehicleAge: String(pricingInputs.vehicleAge),
          annualMileage: String(pricingInputs.annualMileage),
          priorClaims: String(pricingInputs.priorClaims),
        },
        selectedPackage: duplicate.selectedPackage,
        comparisonDeductible: pricingInputs.comparisonDeductible,
        pricingResponse: duplicate.comparison,
        pricingInputs,
        pricingStatus: 'success',
        pricingError: null,
        pricingResponseFromDuplicate: true,
        fieldErrors: {},
        duplicateSourceReference: sourceReference,
        quoteName: duplicate.quoteName,
        saveRequestKey: null,
        saveRequestFingerprint: null,
      }))
    },
    [],
  )
  const resetDraft = useCallback(() => setDraft(initialDraft), [])
  const startNewQuote = resetDraft

  const value = useMemo<QuoteDraftContextValue>(
    () => ({
      ...draft,
      setRiskDetails,
      setRiskFormValues,
      setSelectedPackage,
      setComparisonDeductible,
      setPricingState,
      setFieldErrors,
      setDuplicateSourceReference,
      setQuoteName,
      setSaveRequest,
      setDraftFromDuplicate,
      resetDraft,
      startNewQuote,
    }),
    [
      draft,
      setRiskDetails,
      setRiskFormValues,
      setSelectedPackage,
      setComparisonDeductible,
      setPricingState,
      setFieldErrors,
      setDuplicateSourceReference,
      setQuoteName,
      setSaveRequest,
      setDraftFromDuplicate,
      resetDraft,
      startNewQuote,
    ],
  )

  return (
    <QuoteDraftContext.Provider value={value}>
      {children}
    </QuoteDraftContext.Provider>
  )
}
