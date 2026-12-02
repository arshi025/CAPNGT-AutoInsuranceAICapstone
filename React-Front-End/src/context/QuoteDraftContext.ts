import { createContext } from 'react'
import type {
  ComparisonDeductible,
  DuplicateQuoteResponse,
  PackageCode,
  PricingInputs,
  PricingResponse,
  RiskFormValues,
  RiskInputs,
} from '../types/quote'

export type PricingStatus = 'idle' | 'loading' | 'success' | 'error'

export interface PricingState {
  pricingResponse: PricingResponse | null
  pricingInputs: PricingInputs | null
  pricingStatus: PricingStatus
  pricingError: string | null
}

export interface QuoteDraftState {
  riskDetails: RiskInputs | null
  riskFormValues: RiskFormValues
  selectedPackage: PackageCode
  comparisonDeductible: ComparisonDeductible
  pricingResponse: PricingResponse | null
  pricingInputs: PricingInputs | null
  pricingStatus: PricingStatus
  pricingError: string | null
  pricingResponseFromDuplicate: boolean
  fieldErrors: Record<string, string>
  duplicateSourceReference: string | null
  quoteName: string
  saveRequestKey: string | null
  saveRequestFingerprint: string | null
}

export interface QuoteDraftContextValue extends QuoteDraftState {
  setRiskDetails: (riskDetails: RiskInputs | null) => void
  setRiskFormValues: (values: RiskFormValues) => void
  setSelectedPackage: (selectedPackage: PackageCode) => void
  setComparisonDeductible: (deductible: ComparisonDeductible) => void
  setPricingState: (pricingState: PricingState) => void
  setFieldErrors: (fieldErrors: Record<string, string>) => void
  setDuplicateSourceReference: (reference: string | null) => void
  setQuoteName: (quoteName: string) => void
  setSaveRequest: (key: string, fingerprint: string) => void
  setDraftFromDuplicate: (
    duplicate: DuplicateQuoteResponse,
    sourceReference: string,
  ) => void
  resetDraft: () => void
  startNewQuote: () => void
}

export const initialPricingState: PricingState = {
  pricingResponse: null,
  pricingInputs: null,
  pricingStatus: 'idle',
  pricingError: null,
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
  ...initialPricingState,
  pricingResponseFromDuplicate: false,
  fieldErrors: {},
  duplicateSourceReference: null,
  quoteName: '',
  saveRequestKey: null,
  saveRequestFingerprint: null,
}

export const QuoteDraftContext =
  createContext<QuoteDraftContextValue | null>(null)
