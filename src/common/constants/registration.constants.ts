import type { PricingPeriod } from '../types'

export const PRICING_CONFIG: Record<PricingPeriod, { labelKey: string; months: number }> = {
  '6months': { labelKey: 'dormRegistration.pricingPeriods.sixMonths', months: 6 },
  '1year': { labelKey: 'dormRegistration.pricingPeriods.oneYear', months: 12 },
}
