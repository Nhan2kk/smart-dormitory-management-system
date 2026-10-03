import { Droplets, Users, WalletCards, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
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
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0
  const cards = [
    {
      key: 'electricity',
      Icon: Zap,
      tone: 'soft-warning',
      value: `${electricity.toLocaleString(locale)} kWh`,
      note: '',
      noteClass: 'text-success',
    },
    {
      key: 'water',
      Icon: Droplets,
      tone: 'soft-primary',
      value: `${water.toLocaleString(locale, { maximumFractionDigits: 1 })} m³`,
      note: '',
      noteClass: 'text-success',
    },
    {
      key: 'revenue',
      Icon: WalletCards,
      tone: 'soft-danger',
      value: hasPrices
        ? `${estimatedTotal.toLocaleString(locale)} ${t('utilityManagement.currency')}`
        : t('utilityTariff.unavailable'),
      note: '',
      noteClass: 'text-success',
    },
    {
      key: 'occupied',
      Icon: Users,
      tone: 'soft-success',
      value: `${occupiedRooms.toLocaleString(locale)} / ${totalRooms.toLocaleString(locale)}`,
      note: t('utilityManagement.summary.occupancyRate', { value: occupancyRate }),
      noteClass: 'text-app-muted',
    },
  ] as const

  return (
    <div className="grid shrink-0 mb-2 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ key, Icon, tone, value, note, noteClass }) => (
        <article
          key={key}
          className="border-app-border bg-surface flex min-h-24 items-center gap-3 rounded-xl border p-3"
        >
          <span className={`${tone} grid h-12 w-12 shrink-0 place-items-center rounded-full`}>
            <Icon size={25} />
          </span>
          <div className="min-w-0">
            <p className="text-app-muted truncate">{t(`utilityManagement.summary.${key}`)}</p>
            <strong className="text-app mt-1 block truncate text-[22px] font-semibold">
              {value}
            </strong>
            <p className={`mt-0.5 truncate ${noteClass}`}>{note}</p>
          </div>
        </article>
      ))}
    </div>
  )
}
