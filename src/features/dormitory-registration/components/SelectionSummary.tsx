import { AlertTriangle, BedSingle, Building2, CreditCard, Layers, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DormRegistrationSelection, PricingPeriod } from '../../../common/types'
import { PRICING_CONFIG } from '../../../common/constants'

interface SelectionSummaryProps {
  selection: DormRegistrationSelection
  onChangePeriod: (period: PricingPeriod) => void
  onPayNow: () => void
  onPayLater: () => void
  isSubmitting?: boolean
}

export function SelectionSummary({
  selection,
  onChangePeriod,
  onPayNow,
  onPayLater,
  isSubmitting = false,
}: SelectionSummaryProps) {
  const { t, i18n } = useTranslation()
  const { building, floor, room, bed, pricingPeriod } = selection

  const months = PRICING_CONFIG[pricingPeriod].months
  const totalAmount = room ? room.pricePerMonth * months : 0

  const summaryRows = [
    {
      icon: Building2,
      label: t('dormRegistration.summary.building'),
      value: building
        ? building.area
          ? `${building.name} - ${building.area}`
          : building.name
        : '—',
      valueColor: 'text-primary',
      iconColor: 'text-app-muted',
    },
    {
      icon: Layers,
      label: t('dormRegistration.summary.floor'),
      value: floor ? String(floor.floorNumber) : '—',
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
      value: bed ? `${t('dormRegistration.summary.bed')} ${bed.code}` : '—',
      valueColor: 'text-success font-bold',
      iconColor: 'text-success',
    },
  ]

  return (
    <div className="app-scrollbar flex min-h-0 w-full flex-col gap-3 overflow-y-auto pb-1">
      {/* Summary card */}
      <div className="border-app-border bg-surface shrink-0 overflow-hidden rounded-lg border shadow-sm">
        {/* Header */}
        <div className="bg-primary p-4">
          <h3 className="text-sm font-semibold text-on-primary">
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
              className="border-app-border flex items-center justify-between border-b px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Icon size={16} className={iconColor} />
                <span className="text-sm text-app-muted">{label}</span>
              </div>
              <span className={`text-sm font-semibold ${valueColor}`}>{value}</span>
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
                  {t(PRICING_CONFIG[key].labelKey)}
                </option>
              ))}
            </select>
          </div>

          {/* Total */}
          <div className="mt-2 flex items-center justify-between px-3 pt-2">
            <span className="text-sm font-semibold text-primary">
              {t('dormRegistration.summary.total')}
            </span>
            <span className="text-sm font-bold text-primary">
              {room
                ? `${new Intl.NumberFormat(i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN').format(totalAmount)} ${t('dormRegistration.currency')}`
                : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <button
        type="button"
        onClick={onPayNow}
        disabled={isSubmitting}
        className="bg-primary text-on-primary flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg px-8 text-sm font-semibold shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <CreditCard size={16} />
        {t('dormRegistration.payNow')}
      </button>
      <button
        type="button"
        onClick={onPayLater}
        disabled={isSubmitting}
        className="border-primary bg-surface text-primary hover:bg-surface-muted flex h-11 shrink-0 items-center justify-center rounded-lg border px-8 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t('dormRegistration.payLater')}
      </button>

      {/* Warning */}
      <div className="soft-warning border-warning/40 flex shrink-0 items-start gap-3 rounded-lg border p-3">
        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
        <p className="text-[13px] font-normal">{t('dormRegistration.paymentWarning')}</p>
      </div>
    </div>
  )
}
