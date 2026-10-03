import type {
  UtilityPricingMode,
  UtilityTariffTier,
} from '../../../common/types/utility-tariff.type'

export function validTiers(tiers: UtilityTariffTier[], mode: UtilityPricingMode): boolean {
  if (!tiers.length || (mode === 'FLAT_PER_UNIT' && tiers.length !== 1)) return false
  let next = 0
  for (let index = 0; index < tiers.length; index += 1) {
    const tier = tiers[index]
    if (!Number.isFinite(tier.lowerInclusive) || tier.lowerInclusive !== next) return false
    if (tier.unitPrice == null || !Number.isFinite(tier.unitPrice) || tier.unitPrice < 0)
      return false
    if (index === tiers.length - 1) return tier.upperExclusive === null
    if (tier.upperExclusive === null || !Number.isFinite(tier.upperExclusive)) return false
    if (tier.upperExclusive <= tier.lowerInclusive) return false
    next = tier.upperExclusive
  }
  return false
}
