export type PackageCode = 'BASIC' | 'STANDARD' | 'ENHANCED'

export type ComparisonDeductible = 500 | 1000 | 2000

export interface RiskInputs {
  driverAge: number
  vehicleAge: number
  annualMileage: number
  priorClaims: number
}

export type RiskField = keyof RiskInputs

export type RiskFormValues = {
  [Field in RiskField]: string
}

export interface PricingInputs extends RiskInputs {
  comparisonDeductible: ComparisonDeductible
}

export interface RiskFactors {
  driverFactor: number
  mileageFactor: number
  claimsFactor: number
  vehicleFactor: number
}

export interface PackagePrice {
  packageType: PackageCode
  liability: number
  collision: number
  comprehensive: number
  deductibleApplicable: boolean
  deductible: number | null
  annualTotal: number
}

export interface PricingResponse {
  rateVersion: string
  currency: string
  period: string
  riskFactors: RiskFactors
  comparisonDeductible: ComparisonDeductible
  deductibleFactor: number
  basic: PackagePrice
  standard: PackagePrice
  enhanced: PackagePrice
}

export interface QuoteConfigResponse {
  versionCode: string
  description: string
  currency: string
  config: Record<string, unknown>
}

export interface StoredTotals {
  rateVersion: string
  basicTotal: number
  standardTotal: number
  enhancedTotal: number
}

export interface SavedQuoteResponse {
  id: number
  quoteReference: string
  quoteName: string
  selectedPackage: PackageCode
  createdAt: string
  snapshot: {
    inputs: PricingInputs
    comparison: PricingResponse | null
    storedTotals?: StoredTotals | null
    warning?: string | null
  }
}

export interface SaveQuoteRequest {
  quoteName: string
  saveRequestKey: string
  selectedPackage: PackageCode
  pricingInputs: PricingInputs
}

export interface DuplicateQuoteResponse {
  quoteName: string
  selectedPackage: PackageCode
  pricingInputs: PricingInputs
  comparison: PricingResponse
}
