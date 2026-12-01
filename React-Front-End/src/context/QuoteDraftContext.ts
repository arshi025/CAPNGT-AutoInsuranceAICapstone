import { createContext } from 'react'
import type {
  ComparisonDeductible,
  PackageCode,
  RiskFormValues,
  RiskInputs,
} from '../types/quote'

export interface QuoteDraftState {
  riskDetails: RiskInputs | null
  riskFormValues: RiskFormValues
  selectedPackage: PackageCode
  comparisonDeductible: ComparisonDeductible
  fieldErrors: Record<string, string>
  duplicateSourceReference: string | null
}

export interface QuoteDraftContextValue extends QuoteDraftState {
  setRiskDetails: (riskDetails: RiskInputs | null) => void
  setRiskFormValues: (values: RiskFormValues) => void
  setSelectedPackage: (selectedPackage: PackageCode) => void
  setComparisonDeductible: (deductible: ComparisonDeductible) => void
  setFieldErrors: (fieldErrors: Record<string, string>) => void
  setDuplicateSourceReference: (reference: string | null) => void
  resetDraft: () => void
  startNewQuote: () => void
}

export const initialDraft: QuoteDraftState = {
  riskDetails: null,
  riskFormValues: {
    driverAge: '',
    vehicleAge: '',
    annualMileage: '',
    priorClaims: '',
  },
  selectedPackage: 'STANDARD',
  comparisonDeductible: 1000,
  fieldErrors: {},
  duplicateSourceReference: null,
}

export const QuoteDraftContext =
  createContext<QuoteDraftContextValue | null>(null)
