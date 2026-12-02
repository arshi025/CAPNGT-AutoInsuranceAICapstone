import { useCallback, useMemo, useState, type ReactNode } from 'react'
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
      return { ...current, riskDetails, ...initialPricingState }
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
