import { useMemo, useState, type ReactNode } from 'react'
import {
  initialDraft,
  QuoteDraftContext,
  type QuoteDraftContextValue,
  type QuoteDraftState,
} from './QuoteDraftContext'

interface QuoteDraftProviderProps {
  children: ReactNode
}

export function QuoteDraftProvider({ children }: QuoteDraftProviderProps) {
  const [draft, setDraft] = useState<QuoteDraftState>(initialDraft)

  const value = useMemo<QuoteDraftContextValue>(
    () => ({
      ...draft,
      setRiskDetails: (riskDetails) =>
        setDraft((current) => ({ ...current, riskDetails })),
      setRiskFormValues: (riskFormValues) =>
        setDraft((current) => ({ ...current, riskFormValues })),
      setSelectedPackage: (selectedPackage) =>
        setDraft((current) => ({ ...current, selectedPackage })),
      setComparisonDeductible: (comparisonDeductible) =>
        setDraft((current) => ({ ...current, comparisonDeductible })),
      setFieldErrors: (fieldErrors) =>
        setDraft((current) => ({ ...current, fieldErrors })),
      setDuplicateSourceReference: (duplicateSourceReference) =>
        setDraft((current) => ({ ...current, duplicateSourceReference })),
      resetDraft: () => setDraft(initialDraft),
      startNewQuote: () => setDraft(initialDraft),
    }),
    [draft],
  )

  return (
    <QuoteDraftContext.Provider value={value}>
      {children}
    </QuoteDraftContext.Provider>
  )
}
