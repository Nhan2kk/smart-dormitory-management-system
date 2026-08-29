import { AlertTriangle, BedSingle, Building2, CreditCard, Layers, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DormRegistrationSelection, PricingPeriod } from '../../../common/types'
import { PRICING_CONFIG } from '../mocks/dorm-registration.mock'

interface SelectionSummaryProps {
  selection: DormRegistrationSelection
  onChangePeriod: (period: PricingPeriod) => void
  onPayNow: () => void
  onPayLater: () => void
}

function formatCurrency(amount: number): string {
  return amount.toLocaleString('vi-VN') + 'đ'
}

export function SelectionSummary({
  selection,
  onChangePeriod,
  onPayNow,
  onPayLater,
}: SelectionSummaryProps) {
  const { t } = useTranslation()
  const { building, floor, room, bed, pricingPeriod } = selection

  const months = PRICING_CONFIG[pricingPeriod].months
  const totalAmount = room ? room.pricePerMonth * months : 0

  const summaryRows = [
    {
      icon: Building2,
      label: t('dormRegistration.summary.building'),
      value: building ? `${building.name} - ${building.area}` : '—',
      valueColor: 'text-primary',
      iconColor: 'text-app-muted',
    },
    {
      icon: Layers,
      label: t('dormRegistration.summary.floor'),
      value: floor ? floor.name.replace('Tầng ', '') : '—',
      valueColor: 'text-primary',
      iconColor: 'text-app-muted',
    },
    {
      icon: MapPin,
      label: t('dormRegistration.summary.room'),
      value: room?.code ?? '—',
      valueColor: 'text-primary',
      iconColor: 'text-app-muted',
    },
    {
      icon: BedSingle,
      label: t('dormRegistration.summary.bed'),
      value: bed?.label ?? '—',
      valueColor: 'text-success font-bold',
      iconColor: 'text-success',
    },
  ]

  return (
    <div className="app-scrollbar flex w-80 shrink-0 flex-col gap-2 overflow-y-auto pb-2">
      {/* Summary card */}
      <div className="shrink-0 overflow-hidden rounded-lg border border-sky/20 bg-surface shadow-sm">
        {/* Header */}
        <div className="bg-primary p-4">
          <h3 className="text-xl font-semibold text-on-primary">
            {t('dormRegistration.summary.title')}
          </h3>
          <p className="mt-1 text-sm text-on-primary/80">
            {t('dormRegistration.summary.subtitle')}
          </p>
        </div>

        {/* Info rows */}
        <div className="flex flex-col">
          {summaryRows.map(({ icon: Icon, label, value, valueColor, iconColor }) => (
            <div
              key={label}
              className="flex items-center justify-between border-b border-sky/15 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Icon size={16} className={iconColor} />
                <span className="text-sm text-app-muted">{label}</span>
              </div>
              <span className={`text-base font-semibold ${valueColor}`}>{value}</span>
            </div>
          ))}
        </div>

        {/* Pricing section */}
        <div className="border-t border-app-border p-3 shadow-inner">
          {/* Period selector */}
          <div className="flex items-center justify-between border-b border-app-border px-3 py-2.5">
            <span className="text-sm font-bold text-app">
              {t('dormRegistration.summary.pricePeriod')}
            </span>
            <select
              value={pricingPeriod}
              onChange={(e) => onChangePeriod(e.target.value as PricingPeriod)}
              className="rounded-md border border-app-border bg-surface px-2 py-1 text-sm text-app-muted outline-none"
            >
              {(Object.keys(PRICING_CONFIG) as PricingPeriod[]).map((key) => (
                <option key={key} value={key}>
                  {PRICING_CONFIG[key].label}
                </option>
              ))}
            </select>
          </div>

          {/* Total */}
          <div className="mt-2 flex items-center justify-between px-3 pt-2">
            <span className="text-xl font-semibold text-primary">
              {t('dormRegistration.summary.total')}
            </span>
            <span className="text-xl font-bold text-primary">
              {room ? formatCurrency(totalAmount) : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <button
        type="button"
        disabled={!bed}
        onClick={onPayNow}
        className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-8 text-base font-medium text-on-primary shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <CreditCard size={16} />
        {t('dormRegistration.payNow')}
      </button>
      <button
        type="button"
        disabled={!bed}
        onClick={onPayLater}
        className="flex h-11 shrink-0 items-center justify-center rounded-lg border border-primary bg-surface px-8 text-base font-medium text-primary transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t('dormRegistration.payLater')}
      </button>

      {/* Warning */}
      <div className="flex shrink-0 items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-500" />
        <p className="text-sm font-medium text-amber-800">{t('dormRegistration.paymentWarning')}</p>
      </div>
    </div>
  )
}
