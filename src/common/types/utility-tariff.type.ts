export type UtilityCommodity = 'ELECTRICITY' | 'WATER'
export type UtilityPricingMode = 'PROGRESSIVE' | 'FLAT_PER_UNIT'
export type UtilityTariffStatus = 'SCHEDULED' | 'ACTIVE' | 'SUPERSEDED'

export type UtilityTariffTier = {
  lowerInclusive: number
  upperExclusive: number | null
  unitPrice: number | null
}

export type UtilityTariff = {
  id: string
  commodity: UtilityCommodity
  pricingMode: UtilityPricingMode
  effectiveFrom: string
  effectiveTo: string | null
  status: UtilityTariffStatus
  version: number
  tiers: UtilityTariffTier[]
  createdBy: string | null
  createdAt: string
}

export type UtilityTariffCalculation = {
  consumption: number
  estimatedCost: number | null
  priceStatus: string
  tariffVersionId: string | null
  lines: Array<{
    from: number
    to: number | null
    quantity: number
    unitPrice: number
    amount: number
  }>
}
