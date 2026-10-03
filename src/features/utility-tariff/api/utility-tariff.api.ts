import { httpClient } from '../../../common/services/axios'
import type {
  UtilityCommodity,
  UtilityPricingMode,
  UtilityTariff,
  UtilityTariffCalculation,
  UtilityTariffTier,
} from '../../../common/types/utility-tariff.type'

const post = <T>(path: string, body: object) =>
  httpClient<T>(`/management/utility-tariffs/${path}`, {
    method: 'POST',
    body: JSON.stringify(body),
  })

export const utilityTariffApi = {
  search: async (commodity: UtilityCommodity) => {
    const tariffs: UtilityTariff[] = []
    for (let page = 0; page < 100; page += 1) {
      const batch = await post<UtilityTariff[]>('search', { commodity, page, size: 100 })
      tariffs.push(...batch)
      if (batch.length < 100) break
    }
    return tariffs
  },
  create: (data: {
    commodity: UtilityCommodity
    pricingMode: UtilityPricingMode
    effectiveFrom: string
    tiers: UtilityTariffTier[]
  }) => post<UtilityTariff>('create', data),
  preview: (data: {
    consumption: number
    pricingMode: UtilityPricingMode
    tiers: UtilityTariffTier[]
  }) => post<UtilityTariffCalculation>('preview', data),
}
