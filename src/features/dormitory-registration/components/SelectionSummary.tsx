import {
  AlertTriangle,
  Ban,
  BedSingle,
  Building2,
  Clock3,
  CreditCard,
  Layers,
  MapPin,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type {
  DormRegistrationSelection,
  PricingPeriod,
  RegistrationPricePreview,
  RegistrationRecord,
} from '../../../common/types'
import { PRICING_CONFIG } from '../../../common/constants'
import { formatMonths, formatYmd, todayVn } from '../../../common/utils/stayTerm'
import { Button } from '../../../common/components'
import { formatRegistrationCountdown, isRegistrationPaid } from '../utils/registrationStatus'

interface SelectionSummaryProps {
  selection: DormRegistrationSelection
  onChangePeriod: (period: PricingPeriod) => void
  onPayNow: () => void
  onPayLater: () => void
  isSubmitting?: boolean
  activeRegistration?: RegistrationRecord | null
  remainingMs?: number | null
  onPayExisting?: () => void
  onCancelExisting?: () => void
  onGoToCheckIn?: () => void
  onStartNew?: () => void
  /** Đợt đang chọn có kỳ lưu trú cố định: bỏ chọn 6 tháng / 1 năm, hiển thị cách tính. */
  stayTermMode?: boolean
  pricePreview?: RegistrationPricePreview | null
  pricePreviewLoading?: boolean
  /** Đơn hiện tại đã duyệt và có đợt kế tiếp đang mở: cho đăng ký kỳ sau (gia hạn). */
  canRenew?: boolean
}

export function SelectionSummary({
  selection,
  onChangePeriod,
  onPayNow,
  onPayLater,
  isSubmitting = false,
  activeRegistration = null,
  remainingMs = null,
  onPayExisting,
  onCancelExisting,
  onGoToCheckIn,
  onStartNew,
  stayTermMode = false,
  pricePreview = null,
  pricePreviewLoading = false,
  canRenew = false,
}: SelectionSummaryProps) {
  const { t, i18n } = useTranslation()
  const { building, floor, room, bed, pricingPeriod } = selection
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  // Đơn theo kỳ (đã gửi) hoặc đợt đang chọn có kỳ: tính tiền theo kỳ, không còn chọn 6 tháng / 1 năm.
  const termRegistration = activeRegistration?.stayEndDate ? activeRegistration : null
  const termMode = activeRegistration ? Boolean(termRegistration) : stayTermMode
  const months = PRICING_CONFIG[pricingPeriod]?.months ?? 0
  const totalAmount = activeRegistration
    ? activeRegistration.totalAmount
    : termMode
      ? (pricePreview?.totalAmount ?? 0)
      : room
        ? room.pricePerMonth * months
        : 0
  const formatMoney = (value: number) => new Intl.NumberFormat(locale).format(value)
  const termStart = termRegistration?.termStartDate ?? pricePreview?.termStartDate
  const termEnd = termRegistration?.termEndDate ?? pricePreview?.termEndDate
  const billed = termRegistration?.billedMonths ?? pricePreview?.billedMonths
  const total = termRegistration?.totalMonths ?? pricePreview?.totalMonths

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
    <div className="app-scrollbar flex w-full flex-col gap-3 pb-1 xl:min-h-0 xl:overflow-y-auto">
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
          {room?.roomTypeName && (
            <p className="px-3 py-2 text-sm text-app-muted">
              {room.roomTypeName} · {formatMoney(room.pricePerMonth)}{' '}
              {t('dormRegistration.currency')}/{t('dormRegistration.stayTerm.month')}
            </p>
          )}
          {termMode ? (
            <div className="space-y-2 border-b border-app-border px-3 py-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-app-muted">{t('dormRegistration.stayTerm.label')}</span>
                <span className="text-app text-right font-semibold">
                  {termStart && termEnd ? `${formatYmd(termStart)} – ${formatYmd(termEnd)}` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-app-muted">
                  {t('dormRegistration.stayTerm.billedMonths')}
                </span>
                <span className="text-app font-semibold">
                  {billed !== undefined && billed !== null
                    ? t('dormRegistration.stayTerm.billedOf', {
                        billed: formatMonths(billed, locale),
                        total: formatMonths(total, locale),
                      })
                    : '—'}
                </span>
              </div>
              {!activeRegistration && (
                <p className="text-app-muted text-[13px]">
                  <span className="font-semibold">{t('dormRegistration.stayTerm.how')}: </span>
                  {pricePreviewLoading
                    ? t('dormRegistration.stayTerm.calculating')
                    : pricePreview
                      ? `${pricePreview.explanation} × ${formatMoney(pricePreview.monthlyPrice)} ${t('dormRegistration.currency')}/${t('dormRegistration.stayTerm.month')}`
                      : t('dormRegistration.stayTerm.pickRoom')}
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between border-b border-app-border px-3 py-2.5">
              <span className="text-sm font-bold text-app">
                {t('dormRegistration.summary.pricePeriod')}
              </span>
              {activeRegistration ? (
                <span className="text-sm font-semibold text-app">
                  {t(PRICING_CONFIG[pricingPeriod].labelKey)}
                </span>
              ) : (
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
              )}
            </div>
          )}

          {/* Total / Payment status */}
          {activeRegistration ? (
            <div className="mt-2 flex items-center justify-between px-3 pt-2">
              <span className="text-sm font-semibold text-app">
                {t('dormRegistration.summary.paymentStatus')}
              </span>
              <span
                className={`status-badge text-[13px] ${isRegistrationPaid(activeRegistration.status) ? 'soft-success' : 'soft-warning'}`}
              >
                {t(
                  `dormRegistration.paymentStatusValue.${isRegistrationPaid(activeRegistration.status) ? 'paid' : 'pending'}`,
                )}
              </span>
            </div>
          ) : (
            <div className="mt-2 flex items-center justify-between px-3 pt-2">
              <span className="text-sm font-semibold text-primary">
                {t('dormRegistration.summary.total')}
              </span>
              <span className="text-sm font-bold text-primary">
                {room && (!termMode || pricePreview)
                  ? `${formatMoney(totalAmount)} ${t('dormRegistration.currency')}`
                  : '—'}
              </span>
            </div>
          )}
        </div>
      </div>

      {activeRegistration ? (
        <ActiveRegistrationPanel
          registration={activeRegistration}
          remainingMs={remainingMs}
          isSubmitting={isSubmitting}
          onPayExisting={onPayExisting}
          onCancelExisting={onCancelExisting}
          onGoToCheckIn={onGoToCheckIn}
          onStartNew={onStartNew}
          canRenew={canRenew}
        />
      ) : (
        <>
          {/* Action buttons */}
          <button
            type="button"
            onClick={onPayNow}
            disabled={isSubmitting || (termMode && !pricePreview)}
            className="bg-primary text-on-primary flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-8 text-sm font-semibold shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CreditCard size={16} />
            {t('dormRegistration.payNow')}
          </button>
          <button
            type="button"
            onClick={onPayLater}
            disabled={isSubmitting || (termMode && !pricePreview)}
            className="border-primary bg-surface text-primary hover:bg-surface-muted flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border px-8 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('dormRegistration.payLater')}
          </button>

          {/* Warning */}
          <div className="soft-warning border-warning/40 flex shrink-0 items-start gap-3 rounded-lg border p-3">
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <p className="text-[13px] font-normal">{t('dormRegistration.paymentWarning')}</p>
          </div>
        </>
      )}
    </div>
  )
}

function ActiveRegistrationPanel({
  registration,
  remainingMs,
  isSubmitting,
  onPayExisting,
  onCancelExisting,
  onGoToCheckIn,
  onStartNew,
  canRenew = false,
}: {
  registration: RegistrationRecord
  remainingMs: number | null
  isSubmitting: boolean
  onPayExisting?: () => void
  onCancelExisting?: () => void
  onGoToCheckIn?: () => void
  onStartNew?: () => void
  canRenew?: boolean
}) {
  const { t, i18n } = useTranslation()
  const { status } = registration
  const isPendingPayment = status === 'pending_payment'
  const isReadyForCheckIn = status === 'approved' || status === 'paid'
  const isRejected = status === 'rejected'
  const isCancelled = status === 'cancelled'
  const isExpired = status === 'expired'

  const totalAmount = new Intl.NumberFormat(
    i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN',
  ).format(registration.totalAmount)
  // Đơn theo kỳ đã duyệt nhưng chưa tới ngày bắt đầu ở: nhận phòng từ ngày đó.
  const notStarted =
    status === 'approved' && registration.stayStartDate && registration.stayStartDate > todayVn()

  return (
    <div className="flex shrink-0 flex-col gap-3">
      {notStarted && (
        <div className="soft-primary rounded-lg p-3 text-left text-[13px]">
          {t('dormRegistration.stayTerm.checkInFrom', {
            date: formatYmd(registration.stayStartDate),
          })}
        </div>
      )}
      {registration.bedHandoverPending && (
        <div className="soft-warning flex items-start gap-2 rounded-lg p-3 text-left text-[13px]">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <p>{t('dormRegistration.stayTerm.handoverPending')}</p>
        </div>
      )}
      {isPendingPayment && (
        <div className="border-app-border bg-surface rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <span className="text-app-muted text-[13px]">
              {t('dormRegistration.existing.amountLabel')}
            </span>
            <span className="text-danger text-sm font-semibold">
              {totalAmount} {t('dormRegistration.currency')}
            </span>
          </div>
          <div className="border-app-border mt-3 flex items-center justify-between border-t pt-3">
            <span className="text-app-muted flex items-center gap-1.5 text-[13px]">
              <Clock3 size={14} />
              {t('dormRegistration.existing.countdownLabel')}
            </span>
            <span className="text-warning font-semibold tabular-nums">
              {remainingMs !== null ? formatRegistrationCountdown(remainingMs) : '--:--:--'}
            </span>
          </div>
        </div>
      )}

      {isRejected && (
        <div className="soft-danger rounded-lg p-3 text-left text-[13px]">
          <p className="flex items-center gap-1.5 font-semibold">
            <XCircle size={14} />
            {t('dormRegistration.existing.rejectedReasonLabel')}
          </p>
          <p className="mt-1">
            {registration.processedNote || t('dormRegistration.existing.rejectedNoReason')}
          </p>
        </div>
      )}

      {isExpired && (
        <div className="soft-danger flex items-start gap-3 rounded-lg p-3 text-left text-[13px]">
          <XCircle size={16} className="mt-0.5 shrink-0" />
          <p>{t('dormRegistration.existing.expiredMessage')}</p>
        </div>
      )}

      {isCancelled && (
        <div className="bg-surface-muted text-app-muted flex items-start gap-3 rounded-lg p-3 text-left text-[13px]">
          <Ban size={16} className="mt-0.5 shrink-0" />
          <p>{t('dormRegistration.existing.cancelledMessage')}</p>
        </div>
      )}

      {isPendingPayment && (
        <>
          <button
            type="button"
            onClick={onPayExisting}
            disabled={isSubmitting}
            className="bg-primary text-on-primary flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-8 text-sm font-semibold shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CreditCard size={16} />
            {t('dormRegistration.existing.payNow')}
          </button>
          <Button
            variant="danger"
            onClick={onCancelExisting}
            disabled={isSubmitting}
            className="cursor-pointer"
          >
            {t('dormRegistration.existing.cancel')}
          </Button>
        </>
      )}

      {isReadyForCheckIn && (
        <button
          type="button"
          onClick={onGoToCheckIn}
          className="bg-primary text-on-primary flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-8 text-sm font-semibold shadow-sm transition hover:opacity-90"
        >
          {t('dormRegistration.existing.goToCheckIn')}
        </button>
      )}

      {canRenew && (
        <Button
          variant="secondary"
          onClick={onStartNew}
          className="flex cursor-pointer items-center justify-center gap-2"
        >
          <RotateCcw size={16} />
          {t('dormRegistration.stayTerm.renew')}
        </Button>
      )}

      {isExpired && (
        <Button
          onClick={onStartNew}
          className="flex cursor-pointer items-center justify-center gap-2"
        >
          <RotateCcw size={16} />
          {t('dormRegistration.existing.registerAgain')}
        </Button>
      )}

      {(isCancelled || isRejected) && (
        <Button
          onClick={onStartNew}
          className="flex cursor-pointer items-center justify-center gap-2"
        >
          <RotateCcw size={16} />
          {t('dormRegistration.existing.newRegistration')}
        </Button>
      )}
    </div>
  )
}
