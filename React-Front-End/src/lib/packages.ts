import type {
  ComparisonDeductible,
  PackageCode,
  PackagePrice,
  PricingResponse,
} from '../types/quote'

export interface PackageInfo {
  code: PackageCode
  key: 'basic' | 'standard' | 'enhanced'
  name: string
  tagline: string
  collision: boolean
  comprehensive: boolean
}

export const PACKAGES: PackageInfo[] = [
  {
    code: 'BASIC',
    key: 'basic',
    name: 'Basic',
    tagline: 'Everyday essentials',
    collision: false,
    comprehensive: false,
  },
  {
    code: 'STANDARD',
    key: 'standard',
    name: 'Standard',
    tagline: 'A little more peace of mind',
    collision: true,
    comprehensive: false,
  },
  {
    code: 'ENHANCED',
    key: 'enhanced',
    name: 'Enhanced',
    tagline: 'Broader protection, one place',
    collision: true,
    comprehensive: true,
  },
]

export const DEDUCTIBLES: ComparisonDeductible[] = [500, 1000, 2000]

export function packageName(code: PackageCode) {
  return PACKAGES.find((item) => item.code === code)?.name ?? code
}

export function packagePrice(
  comparison: PricingResponse,
  code: PackageCode,
): PackagePrice {
  const info = PACKAGES.find((item) => item.code === code) ?? PACKAGES[0]
  return comparison[info.key]
}
