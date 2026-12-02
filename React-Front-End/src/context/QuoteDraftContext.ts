import { createContext } from 'react'
import type {
  ComparisonDeductible,
  PackageCode,
  RiskInputs,
} from '../types/quote'

export interface QuoteDraftState {
  riskDetails: RiskInputs | null
  selectedPackage: PackageCode
  comparisonDeductible: ComparisonDeductible
  fieldErrors: Record<string, string>
  duplicateSourceReference: string | null
  /** Suggested name for the next save (filled in by Duplicate & edit). */
  quoteName: string
}

export interface QuoteDraftContextValue extends QuoteDraftState {
  setRiskDetails: (riskDetails: RiskInputs | null) => void
  setSelectedPackage: (selectedPackage: PackageCode) => void
  setComparisonDeductible: (deductible: ComparisonDeductible) => void
  setFieldErrors: (fieldErrors: Record<string, string>) => void
  setDuplicateSourceReference: (reference: string | null) => void
  setQuoteName: (quoteName: string) => void
  loadDuplicate: (draft: {
    riskDetails: RiskInputs
    selectedPackage: PackageCode
    comparisonDeductible: ComparisonDeductible
    quoteName: string
    sourceReference: string
  }) => void
  resetDraft: () => void
  startNewQuote: () => void
}

export const initialDraft: QuoteDraftState = {
  riskDetails: null,
  selectedPackage: 'STANDARD',
  comparisonDeductible: 1000,
  fieldErrors: {},
  duplicateSourceReference: null,
  quoteName: '',
}

export const QuoteDraftContext =
  createContext<QuoteDraftContextValue | null>(null)
