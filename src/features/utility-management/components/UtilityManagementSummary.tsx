import { Droplets, Users, WalletCards, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatCard, StatCardGrid } from '../../../common/components'
import type { UtilityManagementRoom } from '../../../common/types'

type UtilityManagementSummaryProps = {
  rooms: UtilityManagementRoom[]
  occupiedRooms: number
  totalRooms: number
  locale: string
}

export function UtilityManagementSummary({
  rooms,
  occupiedRooms,
  totalRooms,
  locale,
}: UtilityManagementSummaryProps) {
  const { t } = useTranslation()
  const safeRooms = rooms || []
  const electricity = safeRooms.reduce((sum, room) => sum + (room?.electricityKwh ?? 0), 0)
  const water = safeRooms.reduce((sum, room) => sum + (room?.waterM3 ?? 0), 0)
  const hasPrices =
    safeRooms.length > 0 &&
    safeRooms.every((room) => room.electricityCost != null && room.waterCost != null)
  const estimatedTotal = safeRooms.reduce(
    (sum, room) => sum + (room.electricityCost ?? 0) + (room.waterCost ?? 0),
    0,
  )
  // Lý do chưa ra tổng: thiếu giá (giống nhau cho mọi phòng trong tháng) được ưu tiên báo trước thiếu số đo.
  const missingReason =
    safeRooms.find((room) => room.priceStatus?.endsWith('_TARIFF'))?.priceStatus ??
    (safeRooms.length > 0 ? 'MISSING_READINGS' : 'MISSING_TARIFF')
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0

  return (
    <StatCardGrid count={4}>
      <StatCard
        tone="orange"
        icon={Zap}
        label={t('utilityManagement.summary.electricity')}
        value={electricity.toLocaleString(locale)}
        unit="kWh"
      />
      <StatCard
        tone="blue"
        icon={Droplets}
        label={t('utilityManagement.summary.water')}
        value={water.toLocaleString(locale, { maximumFractionDigits: 1 })}
        unit="m³"
      />
      <StatCard
        tone="violet"
        icon={WalletCards}
        label={t('utilityManagement.summary.revenue')}
        value={
          hasPrices
            ? estimatedTotal.toLocaleString(locale)
            : t(`utilityTariff.priceStatus.${missingReason}`, {
                defaultValue: t('utilityTariff.unavailable'),
              })
        }
        unit={hasPrices ? t('utilityManagement.currency') : undefined}
      />
      <StatCard
        tone="green"
        icon={Users}
        label={t('utilityManagement.summary.occupied')}
        value={`${occupiedRooms.toLocaleString(locale)} / ${totalRooms.toLocaleString(locale)}`}
        note={{ text: t('utilityManagement.summary.occupancyRate', { value: occupancyRate }) }}
      />
    </StatCardGrid>
  )
}
