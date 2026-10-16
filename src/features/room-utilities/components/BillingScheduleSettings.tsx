import {
  AlertTriangle,
  CalendarDays,
  Clock3,
  Info,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  Settings,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Button, DateTimePicker } from '../../../common/components'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type { RoomUtilitySchedule } from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
/** Các ngưỡng cảnh báo/xử lý chậm đóng; giới hạn trùng với kiểm tra ở backend. */
const THRESHOLDS = [
  { key: 'warningHours', unit: 'hourUnit', max: 1440 },
  { key: 'level2OverdueDays', unit: 'dayUnit', max: 60 },
  { key: 'violationOverdueDays', unit: 'dayUnit', max: 90 },
  { key: 'level3OverdueDays', unit: 'dayUnit', max: 180 },
  { key: 'level3OverdueCount', unit: 'countUnit', max: 12 },
] as const

export function BillingScheduleSettings() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [items, setItems] = useState<RoomUtilitySchedule[]>([])
  const [busy, setBusy] = useState(false)
  // Mặc định theo quy trình KTX: chốt ngày 25, đóng trong 10 ngày; cảnh báo mức 1 trước hạn 72 giờ,
  // mức 2 khi quá hạn 2 ngày, ghi lỗi khi quá hạn 4 ngày, mức 3 khi quá hạn 15 ngày hoặc 3 kỳ.
  const defaults = {
    closeDay: 25,
    closeHour: 0,
    paymentDays: 10,
    dueHour: 17,
    automaticIssue: false,
    effectiveFrom: '',
    warningHours: 72,
    level2OverdueDays: 2,
    violationOverdueDays: 4,
    level3OverdueDays: 15,
    level3OverdueCount: 3,
  }
  const [form, setForm] = useState(defaults)
  const load = useCallback(
    () =>
      roomUtilityApi
        .schedules()
        .then(setItems)
        .catch((e) => notify(localizeSystemText(getErrorMessage(e), t), 'error')),
    [notify, t],
  )
  useEffect(() => {
    void load()
  }, [load])
  const save = async () => {
    setBusy(true)
    try {
      await roomUtilityApi.configure({
        ...form,
        effectiveFrom: new Date(form.effectiveFrom).toISOString(),
      })
      await load()
      notify(t('roomUtility.saved'), 'success')
    } catch (e) {
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section
      className="border-app-border bg-surface shrink-0 rounded-xl border p-4 shadow-sm text-[13px]"
      aria-labelledby="billing-schedule-title"
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="bg-secondary/15 text-primary grid h-8 w-8 place-items-center rounded-lg">
          <Settings size={18} aria-hidden="true" />
        </span>
        <h2 id="billing-schedule-title" className="text-app text-[14px] font-semibold">
          {t('roomUtility.configurationInfo')}
        </h2>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(4,minmax(0,1fr))_minmax(200px,1.15fr)_minmax(220px,1.3fr)]">
          {(['closeDay', 'closeHour', 'paymentDays', 'dueHour'] as const).map((key) => {
            const isDay = key === 'closeDay' || key === 'paymentDays'
            const Icon = isDay ? CalendarDays : Clock3
            return (
              <label key={key} className="text-app flex min-w-0 flex-col gap-2">
                <span className="font-semibold">
                  {t(`roomUtility.${key}`)} <span className="text-danger">*</span>
                </span>
                <span className="border-app-border focus-within:border-primary flex h-10 overflow-hidden rounded-md border">
                  <span className="border-app-border bg-surface-muted text-app-muted grid w-10 shrink-0 place-items-center border-r">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <input
                    type="number"
                    required
                    disabled={busy}
                    min={isDay ? 1 : 0}
                    max={key === 'closeDay' ? 28 : key === 'paymentDays' ? 60 : 23}
                    value={form[key]}
                    onChange={(event) => setForm({ ...form, [key]: Number(event.target.value) })}
                    className="bg-surface text-app min-w-0 flex-1 px-3 font-medium outline-none disabled:opacity-60"
                  />
                  <span className="border-app-border bg-surface-muted text-app-muted flex shrink-0 items-center border-l px-3">
                    {t(isDay ? 'roomUtility.dayUnit' : 'roomUtility.hourUnit')}
                  </span>
                </span>
                <span className="text-app-muted">{t(`roomUtility.fieldHints.${key}`)}</span>
              </label>
            )
          })}
          <label className="text-app flex min-w-0 flex-col gap-2">
            <span className="font-semibold">
              {t('roomUtility.effectiveFrom')} <span className="text-danger">*</span>
            </span>
            <span className="border-app-border focus-within:border-primary flex h-10 rounded-md border">
              <span className="border-app-border bg-surface-muted text-app-muted grid w-10 shrink-0 place-items-center rounded-l-md border-r">
                <CalendarDays size={16} aria-hidden="true" />
              </span>
              <DateTimePicker
                required
                disabled={busy}
                value={form.effectiveFrom}
                onChange={(value) => setForm({ ...form, effectiveFrom: value })}
                className="min-w-0 flex-1 [&_.form-input]:h-full [&_.form-input]:rounded-l-none [&_.form-input]:border-0 [&_.form-input]:shadow-none"
              />
            </span>
            <span className="text-app-muted">{t('roomUtility.fieldHints.effectiveFrom')}</span>
          </label>
          <div className="flex items-start gap-3 pt-1 xl:pt-6">
            <button
              type="button"
              role="switch"
              aria-checked={form.automaticIssue}
              aria-labelledby="billing-automatic-label"
              disabled={busy}
              onClick={() => setForm({ ...form, automaticIssue: !form.automaticIssue })}
              className={`focus-visible:ring-primary relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 ${form.automaticIssue ? 'bg-primary' : 'bg-app-border'}`}
            >
              <span
                className={`bg-surface h-5 w-5 rounded-full shadow-sm transition-transform ${form.automaticIssue ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
            <div>
              <p id="billing-automatic-label" className="text-app font-semibold">
                {t('roomUtility.automaticIssue')}
              </p>
              <p className="text-app-muted mt-1">{t('roomUtility.fieldHints.automaticIssue')}</p>
            </div>
          </div>
        </div>
        <h3 className="text-app mt-5 mb-3 flex items-center gap-2 text-[13px] font-semibold">
          <AlertTriangle size={16} className="text-warning" aria-hidden="true" />
          {t('roomUtility.thresholdsTitle')}
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {THRESHOLDS.map(({ key, unit, max }) => (
            <label key={key} className="text-app flex min-w-0 flex-col gap-2">
              <span className="font-semibold">
                {t(`roomUtility.${key}`)} <span className="text-danger">*</span>
              </span>
              <span className="border-app-border focus-within:border-primary flex h-10 overflow-hidden rounded-md border">
                <input
                  type="number"
                  required
                  disabled={busy}
                  min={1}
                  max={max}
                  value={form[key]}
                  onChange={(event) => setForm({ ...form, [key]: Number(event.target.value) })}
                  className="bg-surface text-app min-w-0 flex-1 px-3 font-medium outline-none disabled:opacity-60"
                />
                <span className="border-app-border bg-surface-muted text-app-muted flex shrink-0 items-center border-l px-3">
                  {t(`roomUtility.${unit}`)}
                </span>
              </span>
              <span className="text-app-muted">{t(`roomUtility.thresholdHints.${key}`)}</span>
            </label>
          ))}
        </div>
        <div className="border-primary/15 bg-secondary/10 mt-5 flex items-start gap-3 rounded-lg border px-4 py-3">
          <Info size={22} className="text-primary mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-primary font-semibold">{t('roomUtility.timezoneTitle')}</p>
            <p className="text-app-muted mt-1">{t('roomUtility.timezoneHint')}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-3">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => setForm({ ...defaults })}
            className="inline-flex items-center justify-center gap-2"
          >
            <RotateCcw size={16} aria-hidden="true" />
            {t('roomUtility.resetConfiguration')}
          </Button>
          <Button
            type="submit"
            disabled={busy || !form.effectiveFrom}
            className="inline-flex items-center justify-center gap-2"
          >
            {busy ? (
              <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <LockKeyhole size={16} aria-hidden="true" />
            )}
            {t(busy ? 'roomUtility.loading' : 'roomUtility.saveConfiguration')}
          </Button>
        </div>
      </form>
      {items.length > 0 && (
        <details className="border-app-border text-app-muted mt-4 border-t pt-3">
          <summary className="cursor-pointer">{t('roomUtility.configurationHistory')}</summary>
          <div className="mt-2 max-h-28 overflow-auto">
            {items.map((item) => (
              <p key={item.id} className="border-app-border border-b py-2 last:border-0">
                {t('roomUtility.scheduleSummary', {
                  day: item.closeDay,
                  hour: item.closeHour,
                  days: item.paymentDays,
                  dueHour: item.dueHour,
                  from: new Date(item.effectiveFrom).toLocaleString(undefined, {
                    timeZone: 'Asia/Ho_Chi_Minh',
                  }),
                })}{' '}
                · {t(item.automaticIssue ? 'roomUtility.autoOn' : 'roomUtility.autoOff')}
                <br />
                {t('roomUtility.scheduleThresholds', {
                  hours: item.warningHours,
                  level2: item.level2OverdueDays,
                  violation: item.violationOverdueDays,
                  level3: item.level3OverdueDays,
                  count: item.level3OverdueCount,
                })}
              </p>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
