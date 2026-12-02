import type {
  PackageCode,
  PackagePrice,
  PricingInputs,
  PricingResponse,
} from '../types/quote'

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

export function formatUsd(amount: number) {
  return usdFormatter.format(amount)
}

export function formatFactor(factor: number) {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 3,
  }).format(factor)
}

export function pricingInputsMatch(
  first: PricingInputs | null,
  second: PricingInputs | null,
) {
  return (
    first !== null &&
    second !== null &&
    first.driverAge === second.driverAge &&
    first.vehicleAge === second.vehicleAge &&
    first.annualMileage === second.annualMileage &&
    first.priorClaims === second.priorClaims &&
    first.comparisonDeductible === second.comparisonDeductible
  )
}

export function getPackagePrice(
  response: PricingResponse,
  packageCode: PackageCode,
): PackagePrice {
  switch (packageCode) {
    case 'BASIC':
      return response.basic
    case 'STANDARD':
      return response.standard
    case 'ENHANCED':
      return response.enhanced
  }
}
