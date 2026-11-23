import { Calculator, Info, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  UtilityCommodity,
  UtilityPricingMode,
  UtilityTariff,
  UtilityTariffCalculation,
  UtilityTariffTier,
} from '../../../common/types/utility-tariff.type'
import { utilityTariffApi } from '../api/utility-tariff.api'
import { validTiers } from '../validation/utility-tariff.validation'
import { TariffTierEditor } from './TariffTierEditor'

type Props = {
  commodity: UtilityCommodity
  initial?: UtilityTariff
  /** Đã có giá đang/đã áp dụng: giá mới chỉ được bắt đầu từ tháng sau. */
  priceInUse?: boolean
  onClose: () => void
  onCreated: (tariff: UtilityTariff) => void
}

const today = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''
  return `${value('year')}-${value('month')}-${value('day')}`
}

/** Tháng sớm nhất được chọn (yyyy-MM): tháng sau khi đang có giá, tháng này nếu chưa từng có giá. */
const earliestMonth = (priceInUse: boolean) => {
  const [year, month] = today().split('-').map(Number)
  const next = new Date(Date.UTC(year, month - 1 + (priceInUse ? 1 : 0), 1))
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`
}

export function TariffConfigModal({
  commodity,
  initial,
  priceInUse = true,
  onClose,
  onCreated,
}: Props) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const readonly = !!initial
  const [mode, setMode] = useState<UtilityPricingMode>(
    initial?.pricingMode ?? (commodity === 'WATER' ? 'FLAT_PER_UNIT' : 'PROGRESSIVE'),
  )
  const minMonth = earliestMonth(priceInUse)
  // Giá chỉ đổi theo tháng: luôn hiệu lực từ ngày 01 (yyyy-MM-01).
  const [effectiveFrom, setEffectiveFrom] = useState(initial?.effectiveFrom ?? `${minMonth}-01`)
  const [tiers, setTiers] = useState<UtilityTariffTier[]>(
    initial?.tiers.map((tier) => ({ ...tier })) ?? [
      { lowerInclusive: 0, upperExclusive: null, unitPrice: null },
    ],
  )
  const [consumption, setConsumption] = useState(commodity === 'WATER' ? 10 : 250)
  const [preview, setPreview] = useState<UtilityTariffCalculation | null>(null)
  const [saving, setSaving] = useState(false)
  const [previewBusy, setPreviewBusy] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const valid =
    !!effectiveFrom &&
    (readonly || effectiveFrom.slice(0, 7) >= minMonth) &&
    validTiers(tiers, mode)
  const money = (value: number | null) =>
    value == null
      ? t('utilityTariff.unavailable')
      : `${new Intl.NumberFormat(locale).format(value)} ${t('utilityTariff.currency')}`

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose, saving])

  const changeMode = (value: UtilityPricingMode) => {
    setMode(value)
    if (value === 'FLAT_PER_UNIT')
      setTiers([
        { lowerInclusive: 0, upperExclusive: null, unitPrice: tiers[0]?.unitPrice ?? null },
      ])
    setPreview(null)
  }
  const calculate = async () => {
    if (!valid || !Number.isFinite(consumption) || consumption < 0) return
    setPreviewBusy(true)
    try {
      setPreview(await utilityTariffApi.preview({ consumption, pricingMode: mode, tiers }))
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    } finally {
      setPreviewBusy(false)
    }
  }
  const create = async () => {
    if (!valid || saving) return
    setSaving(true)
    try {
      const tariff = await utilityTariffApi.create({
        commodity,
        pricingMode: mode,
        effectiveFrom,
        tiers,
      })
      onCreated(tariff)
      notify(t('utilityTariff.created'), 'success')
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="mobile-overlay fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={readonly ? t('utilityTariff.detail') : t('utilityTariff.addConfiguration')}
        className="border-app-border bg-surface flex max-h-[calc(100dvh-24px)] w-full max-w-3xl flex-col overflow-hidden rounded-xl border shadow-xl"
      >
        <header className="border-app-border flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="text-app text-[18px] font-semibold">
            {readonly
              ? t('utilityTariff.detail')
              : t('utilityTariff.editorTitle', {
                  resource: t(`utilityTariff.${commodity.toLowerCase()}`),
                })}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={t('common.close')}
            className="text-app-muted rounded-lg p-2 hover:bg-secondary/10"
          >
            <X size={18} />
          </button>
        </header>

        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <div className="border-app-border bg-secondary/10 flex items-start gap-2 rounded-lg border p-3">
            <Info size={17} className="text-primary mt-0.5 shrink-0" />
            <div>
              <p className="text-app font-medium">{t('utilityTariff.globalScope')}</p>
              <p className="text-app-muted">{t('utilityTariff.estimateNotice')}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-app-muted grid gap-1">
              {t('utilityTariff.mode')}
              <select
                value={mode}
                disabled={readonly}
                onChange={(event) => changeMode(event.target.value as UtilityPricingMode)}
                className="border-app-border bg-surface text-app h-[var(--control-height)] rounded-[var(--control-radius)] border px-3"
              >
                <option value="PROGRESSIVE">{t('utilityTariff.progressive')}</option>
                <option value="FLAT_PER_UNIT">{t('utilityTariff.flat')}</option>
              </select>
            </label>
            <label className="text-app-muted grid gap-1">
              {t('utilityTariff.effectiveMonth')}
              <input
                type="month"
                value={effectiveFrom.slice(0, 7)}
                min={readonly ? undefined : minMonth}
                disabled={readonly}
                onChange={(event) => {
                  if (!event.target.value) return
                  setEffectiveFrom(`${event.target.value}-01`)
                  setPreview(null)
                }}
                className="border-app-border bg-surface text-app h-[var(--control-height)] rounded-[var(--control-radius)] border px-3"
              />
            </label>
          </div>
          {!readonly && (
            <p className="text-app-muted -mt-2">
              {t('utilityTariff.effectiveMonthHint', {
                date: `01/${effectiveFrom.slice(5, 7)}/${effectiveFrom.slice(0, 4)}`,
              })}
            </p>
          )}

          <TariffTierEditor
            tiers={tiers}
            disabled={readonly}
            mode={mode}
            commodity={commodity}
            onChange={(value) => {
              setTiers(value)
              setPreview(null)
            }}
          />
          {!valid && tiers.some((tier) => tier.unitPrice != null) && (
            <p className="text-danger">{t('utilityTariff.invalidTiers')}</p>
          )}

          <section className="border-app-border bg-surface-muted rounded-lg border p-3">
            <h3 className="text-app mb-2 flex items-center gap-2 text-sm font-semibold">
              <Calculator size={16} className="text-primary" />
              {t('utilityTariff.preview')}
            </h3>
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-app-muted grid w-full max-w-48 gap-1">
                {t('utilityTariff.consumption')} ({commodity === 'ELECTRICITY' ? 'kWh' : 'm³'})
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={consumption}
                  onChange={(event) => {
                    setConsumption(Number(event.target.value))
                    setPreview(null)
                  }}
                  className="border-app-border bg-surface text-app h-[var(--control-height)] rounded-[var(--control-radius)] border px-3"
                />
              </label>
              <button
                type="button"
                disabled={!valid || previewBusy || !Number.isFinite(consumption) || consumption < 0}
                onClick={() => void calculate()}
                className="border-app-border bg-surface text-primary rounded-lg border px-4 py-2 font-medium disabled:opacity-50"
              >
                {previewBusy ? t('utilityTariff.loading') : t('utilityTariff.calculate')}
              </button>
              {preview && (
                <div className="border-app-border min-w-40 border-l pl-3">
                  <p className="text-app-muted">{t('utilityTariff.estimatedCost')}</p>
                  <strong className="text-primary text-sm font-semibold">
                    {money(preview.estimatedCost)}
                  </strong>
                </div>
              )}
            </div>
            {preview && preview.lines.some((line) => line.quantity > 0) && (
              <div className="border-app-border mt-3 space-y-1 border-t pt-2">
                {preview.lines
                  .filter((line) => line.quantity > 0)
                  .map((line, index) => (
                    <p key={index} className="text-app-muted flex justify-between gap-3">
                      <span>
                        {t('utilityTariff.tierNumber', { number: index + 1 })}: {line.quantity} ×{' '}
                        {money(line.unitPrice)}
                      </span>
                      <span className="text-app shrink-0">{money(line.amount)}</span>
                    </p>
                  ))}
              </div>
            )}
          </section>
        </div>

        <footer className="border-app-border flex shrink-0 justify-end gap-2 border-t px-4 py-3">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="border-app-border text-app rounded-lg border px-4 py-2"
          >
            {readonly ? t('common.close') : t('common.cancel')}
          </button>
          {!readonly && (
            <button
              type="button"
              disabled={saving || !valid}
              onClick={() => void create()}
              className="bg-primary text-on-primary rounded-lg px-4 py-2 font-medium disabled:opacity-50"
            >
              {saving ? t('utilityTariff.loading') : t('utilityTariff.saveConfiguration')}
            </button>
          )}
        </footer>
      </section>
    </div>
  )
}
