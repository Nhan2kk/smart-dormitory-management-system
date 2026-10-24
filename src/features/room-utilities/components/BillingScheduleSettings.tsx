import {
  AlarmClock,
  CalendarDays,
  CalendarRange,
  Eye,
  Gavel,
  Hourglass,
  Info,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, DateTimePicker } from '../../../common/components'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type {
  RoomUtilitySchedule,
  RoomUtilityScheduleInput,
  RoomUtilitySchedulePreview,
} from '../../../common/types'
import { roomUtilityApi } from '../api/room-utility.api'
import { formatVnDateTime } from '../utils/bill-stage'

type Form = Omit<RoomUtilityScheduleInput, 'effectiveFrom'> & { effectiveFrom: string }
type NumberKey = {
  [K in keyof Form]: Form[K] extends number ? K : never
}[keyof Form]

/**
 * Giá trị mặc định theo quy định KTX: chốt 00:00 ngày 01 (kỳ = trọn tháng trước), hạn hết 23:59 ngày
 * 10, ân hạn 5 ngày (ghi lỗi hết ngày 15), nhắc trước hạn 72 giờ, nhắc nợ 08:00 mỗi ngày, cảnh báo
 * cuối trước khi hết ân hạn 48 giờ, đề nghị kỷ luật khi quá hạn 30 ngày hoặc 3 lỗi trong 12 tháng.
 * Trùng với RoomUtilityPolicy.DEFAULT ở backend.
 */
const DEFAULTS: Form = {
  closeDay: 1,
  closeHour: 0,
  dueDayOfMonth: 10,
  dueHour: 23,
  dueMinute: 59,
  minPaymentDays: 3,
  dueSoonWarningHours: 72,
  dailyReminderHour: 8,
  gracePeriodDays: 5,
  finalWarningHoursBeforeGraceEnd: 48,
  suspensionEnabled: true,
  disciplineOverdueDays: 30,
  disciplineViolationCount: 3,
  disciplineWindowMonths: 12,
  automaticIssue: false,
  effectiveFrom: '',
}

/** Giới hạn từng ô, trùng với kiểm tra @Min/@Max ở backend (ScheduleInput). */
const LIMITS: Record<NumberKey, [number, number]> = {
  closeDay: [1, 31],
  closeHour: [0, 23],
  dueDayOfMonth: [1, 31],
  dueHour: [0, 23],
  dueMinute: [0, 59],
  minPaymentDays: [1, 15],
  dueSoonWarningHours: [1, 720],
  dailyReminderHour: [0, 23],
  gracePeriodDays: [1, 30],
  finalWarningHoursBeforeGraceEnd: [1, 720],
  disciplineOverdueDays: [2, 180],
  disciplineViolationCount: [2, 12],
  disciplineWindowMonths: [1, 24],
}

/**
 * Đưa một phiên bản đã lưu vào form để BQL sửa tiếp, tránh các ô không sửa bị quay về mặc định.
 * Thời điểm hiệu lực để trống vì phiên bản mới phải có hiệu lực ở tương lai. Cấu hình cũ chưa có
 * "hạn theo ngày" thì tạm lấy ngày mặc định và báo BQL kiểm tra lại.
 */
function formOf(s: RoomUtilitySchedule): Form {
  return {
    closeDay: s.closeDay,
    closeHour: s.closeHour,
    dueDayOfMonth: s.dueDayOfMonth ?? DEFAULTS.dueDayOfMonth,
    dueHour: s.dueHour,
    dueMinute: s.dueMinute,
    minPaymentDays: s.minPaymentDays,
    dueSoonWarningHours: s.dueSoonWarningHours,
    dailyReminderHour: s.dailyReminderHour,
    gracePeriodDays: s.gracePeriodDays,
    finalWarningHoursBeforeGraceEnd: s.finalWarningHoursBeforeGraceEnd,
    suspensionEnabled: s.suspensionEnabled,
    disciplineOverdueDays: s.disciplineOverdueDays,
    disciplineViolationCount: s.disciplineViolationCount,
    disciplineWindowMonths: s.disciplineWindowMonths,
    automaticIssue: s.automaticIssue,
    effectiveFrom: '',
  }
}

const currentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Một nhóm cấu hình có tiêu đề và icon. */
function Group({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
}) {
  return (
    <fieldset className="border-app-border rounded-lg border p-3">
      <legend className="text-app flex items-center gap-2 px-1 font-semibold">
        <Icon size={16} className="text-primary" aria-hidden="true" />
        {title}
      </legend>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">{children}</div>
    </fieldset>
  )
}

/** Ô nhập có nhãn, đơn vị, câu giải thích và lỗi kiểm tra (nếu có). */
function Field({
  label,
  hint,
  unit,
  error,
  children,
}: {
  label: string
  hint: string
  unit?: string
  error?: string | null
  children: ReactNode
}) {
  return (
    <label className="text-app flex min-w-0 flex-col gap-1.5">
      <span className="font-semibold">
        {label} <span className="text-danger">*</span>
      </span>
      <span
        className={`${error ? 'border-danger' : 'border-app-border'} focus-within:border-primary flex h-10 overflow-hidden rounded-md border`}
      >
        {children}
        {unit && (
          <span className="border-app-border bg-surface-muted text-app-muted flex shrink-0 items-center border-l px-3">
            {unit}
          </span>
        )}
      </span>
      {error && <span className="text-danger text-[12px]">{error}</span>}
      <span className="text-app-muted">{hint}</span>
    </label>
  )
}

/**
 * Cấu hình lịch chốt, hạn đóng và các mốc xử lý khi chậm đóng điện nước. Bảng "Xem trước các mốc" tính
 * lại ngay khi sửa ô (gọi API preview), để BQL thấy chính xác ngày giờ từng mốc trước khi lưu.
 */
export function BillingScheduleSettings() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [items, setItems] = useState<RoomUtilitySchedule[]>([])
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState<Form>(DEFAULTS)
  const [month, setMonth] = useState(currentMonth)
  const [preview, setPreview] = useState<RoomUtilitySchedulePreview | null>(null)
  const [previewing, setPreviewing] = useState(false)
  // Server từ chối cấu hình đang nhập (lý do báo bằng toast): ẩn bảng mốc cũ cho khỏi hiểu nhầm.
  const [previewRejected, setPreviewRejected] = useState(false)
  // Mốc "bây giờ" chụp lúc mở form, dùng để kiểm tra thời điểm hiệu lực phải ở tương lai.
  const [openedAt] = useState(() => Date.now())
  const fail = useCallback(
    (e: unknown) => notify(localizeSystemText(getErrorMessage(e), t), 'error'),
    [notify, t],
  )
  // Phiên bản mới nhất (đang áp dụng hoặc sắp áp dụng) làm gốc của form.
  const [base, setBase] = useState<RoomUtilitySchedule | null>(null)
  const load = useCallback(
    () =>
      roomUtilityApi
        .schedules()
        .then((list) => {
          // Backend trả về mới nhất trước.
          const latest = list[0] ?? null
          setItems(list)
          setBase(latest)
          setForm(latest ? formOf(latest) : DEFAULTS)
        })
        .catch(fail),
    [fail],
  )
  useEffect(() => {
    void load()
  }, [load])

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }))
  const numberInput = (key: NumberKey) => (
    <input
      type="number"
      required
      disabled={busy}
      min={LIMITS[key][0]}
      max={LIMITS[key][1]}
      value={form[key]}
      onChange={(event) => set(key, Number(event.target.value))}
      className="bg-surface text-app min-w-0 flex-1 px-3 font-medium outline-none disabled:opacity-60"
    />
  )
  const daySelect = (key: 'closeDay' | 'dueDayOfMonth') => (
    <select
      disabled={busy}
      value={form[key]}
      onChange={(event) => set(key, Number(event.target.value))}
      className="bg-surface text-app min-w-0 flex-1 px-3 font-medium outline-none disabled:opacity-60"
    >
      {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
      <option value={31}>{t('roomUtility.lastDayOfMonth')}</option>
    </select>
  )

  // Kiểm tra ngay trên form (trùng quy tắc backend) để báo lỗi trước khi gọi API.
  const errors = useMemo(() => {
    const out: Partial<Record<keyof Form, string>> = {}
    for (const [key, [min, max]] of Object.entries(LIMITS) as [NumberKey, [number, number]][])
      if (!Number.isInteger(form[key]) || form[key] < min || form[key] > max)
        out[key] = `${min} – ${max}`
    const maxFinal = form.gracePeriodDays * 24
    if (!out.finalWarningHoursBeforeGraceEnd && form.finalWarningHoursBeforeGraceEnd >= maxFinal)
      out.finalWarningHoursBeforeGraceEnd = t('roomUtility.scheduleErrors.finalWarning', {
        max: maxFinal,
      })
    if (!out.disciplineOverdueDays && form.disciplineOverdueDays <= form.gracePeriodDays)
      out.disciplineOverdueDays = t('roomUtility.scheduleErrors.discipline', {
        grace: form.gracePeriodDays,
      })
    return out
  }, [form, t])
  const valid = Object.keys(errors).length === 0
  const effectiveError =
    form.effectiveFrom && new Date(form.effectiveFrom).getTime() <= openedAt
      ? t('roomUtility.scheduleErrors.effectiveFrom')
      : null

  const payload = useCallback(
    (f: Form): RoomUtilityScheduleInput => ({
      ...f,
      effectiveFrom: f.effectiveFrom ? new Date(f.effectiveFrom).toISOString() : null,
    }),
    [],
  )

  // Xem trước các mốc: gọi lại sau khi ngừng gõ 400 ms, chỉ khi form hợp lệ. Bỏ qua kết quả của
  // lần gọi cũ nếu form đã đổi; server từ chối thì xóa bảng cũ để không hiện mốc sai với form.
  useEffect(() => {
    if (!valid) return
    let stale = false
    const timer = window.setTimeout(() => {
      setPreviewing(true)
      roomUtilityApi
        .previewSchedule(payload(form), month)
        .then((result) => {
          if (stale) return
          setPreview(result)
          setPreviewRejected(false)
        })
        .catch((e: unknown) => {
          if (stale) return
          setPreview(null)
          setPreviewRejected(true)
          fail(e)
        })
        .finally(() => {
          if (!stale) setPreviewing(false)
        })
    }, 400)
    return () => {
      stale = true
      window.clearTimeout(timer)
    }
  }, [form, month, valid, payload, fail])

  const save = async () => {
    setBusy(true)
    try {
      await roomUtilityApi.configure(payload(form))
      await load()
      notify(t('roomUtility.saved'), 'success')
    } catch (e) {
      fail(e)
    } finally {
      setBusy(false)
    }
  }

  const date = (v: string) => formatVnDateTime(v, i18n.language)
  const dayLabel = (d: number | null) => (d === 31 ? t('roomUtility.lastDayOfMonth') : String(d))
  const field = (key: keyof Form) => t(`roomUtility.scheduleFields.${key}`)
  const hint = (key: keyof Form) => t(`roomUtility.scheduleFieldHints.${key}`)
  const unit = t('roomUtility.units', { returnObjects: true }) as Record<string, string>

  return (
    <section
      className="border-app-border bg-surface rounded-xl border p-4 text-[13px] shadow-sm"
      aria-labelledby="billing-schedule-title"
    >
      <div className="mb-4 flex items-center gap-3">
        <span className="bg-secondary/15 text-primary grid h-8 w-8 place-items-center rounded-lg">
          <Settings size={18} aria-hidden="true" />
        </span>
        <h2 id="billing-schedule-title" className="text-app text-[14px] font-semibold">
          {t('roomUtility.schedule')}
        </h2>
      </div>
      {/* Màn rộng: form bên trái, xem trước + lưu bên phải (dính khi cuộn). Màn hẹp: xếp chồng. */}
      <form
        className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <div className="min-w-0 space-y-4">
          {/* Cho biết form đang sửa từ phiên bản nào */}
          <div
            className={`${base?.dueDayOfMonth === null ? 'soft-warning' : 'soft-secondary'} rounded-lg px-3 py-2`}
          >
            {base ? (
              <>
                <p className="font-semibold">
                  {t('roomUtility.editingFrom', {
                    from: date(base.effectiveFrom),
                    state: t(
                      new Date(base.effectiveFrom).getTime() > openedAt
                        ? 'roomUtility.editingStates.upcoming'
                        : 'roomUtility.editingStates.current',
                    ),
                  })}
                </p>
                <p>{t('roomUtility.editingHint')}</p>
                {base.dueDayOfMonth === null && <p>{t('roomUtility.editingLegacyDue')}</p>}
              </>
            ) : (
              <p>{t('roomUtility.editingDefaults')}</p>
            )}
          </div>

          <Group icon={CalendarDays} title={t('roomUtility.scheduleGroups.close')}>
            <Field label={field('closeDay')} hint={hint('closeDay')}>
              {daySelect('closeDay')}
            </Field>
            <Field
              label={field('closeHour')}
              hint={hint('closeHour')}
              unit={unit.oClock}
              error={errors.closeHour}
            >
              {numberInput('closeHour')}
            </Field>
          </Group>

          <Group icon={CalendarRange} title={t('roomUtility.scheduleGroups.due')}>
            <Field
              label={field('dueDayOfMonth')}
              hint={hint('dueDayOfMonth')}
              unit={unit.dayOfMonth}
            >
              {daySelect('dueDayOfMonth')}
            </Field>
            <Field
              label={t('roomUtility.scheduleFields.dueTime')}
              hint={t('roomUtility.scheduleFieldHints.dueTime')}
            >
              <input
                type="time"
                required
                disabled={busy}
                value={`${pad(form.dueHour)}:${pad(form.dueMinute)}`}
                onChange={(event) => {
                  const [h, m] = event.target.value.split(':').map(Number)
                  setForm((f) => ({ ...f, dueHour: h || 0, dueMinute: m || 0 }))
                }}
                className="bg-surface text-app min-w-0 flex-1 px-3 font-medium outline-none disabled:opacity-60"
              />
            </Field>
            <Field
              label={field('minPaymentDays')}
              hint={hint('minPaymentDays')}
              unit={unit.day}
              error={errors.minPaymentDays}
            >
              {numberInput('minPaymentDays')}
            </Field>
          </Group>

          <Group icon={AlarmClock} title={t('roomUtility.scheduleGroups.reminder')}>
            <Field
              label={field('dueSoonWarningHours')}
              hint={hint('dueSoonWarningHours')}
              unit={unit.hour}
              error={errors.dueSoonWarningHours}
            >
              {numberInput('dueSoonWarningHours')}
            </Field>
            <Field
              label={field('dailyReminderHour')}
              hint={hint('dailyReminderHour')}
              unit={unit.oClock}
              error={errors.dailyReminderHour}
            >
              {numberInput('dailyReminderHour')}
            </Field>
          </Group>

          <Group icon={Hourglass} title={t('roomUtility.scheduleGroups.grace')}>
            <Field
              label={field('gracePeriodDays')}
              hint={hint('gracePeriodDays')}
              unit={unit.day}
              error={errors.gracePeriodDays}
            >
              {numberInput('gracePeriodDays')}
            </Field>
            <Field
              label={field('finalWarningHoursBeforeGraceEnd')}
              hint={hint('finalWarningHoursBeforeGraceEnd')}
              unit={unit.hour}
              error={errors.finalWarningHoursBeforeGraceEnd}
            >
              {numberInput('finalWarningHoursBeforeGraceEnd')}
            </Field>
            <div className="flex items-start gap-3 pt-1">
              <button
                type="button"
                role="switch"
                aria-checked={form.suspensionEnabled}
                aria-labelledby="billing-suspension-label"
                disabled={busy}
                onClick={() => set('suspensionEnabled', !form.suspensionEnabled)}
                className={`focus-visible:ring-primary relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60 ${form.suspensionEnabled ? 'bg-primary' : 'bg-app-border'}`}
              >
                <span
                  className={`bg-surface h-5 w-5 rounded-full shadow-sm transition-transform ${form.suspensionEnabled ? 'translate-x-5' : 'translate-x-0'}`}
                />
              </button>
              <div>
                <p id="billing-suspension-label" className="text-app font-semibold">
                  {field('suspensionEnabled')}
                </p>
                <p className="text-app-muted mt-1">{hint('suspensionEnabled')}</p>
              </div>
            </div>
          </Group>

          <Group icon={Gavel} title={t('roomUtility.scheduleGroups.discipline')}>
            <Field
              label={field('disciplineOverdueDays')}
              hint={hint('disciplineOverdueDays')}
              unit={unit.day}
              error={errors.disciplineOverdueDays}
            >
              {numberInput('disciplineOverdueDays')}
            </Field>
            <Field
              label={field('disciplineViolationCount')}
              hint={hint('disciplineViolationCount')}
              unit={unit.violations}
              error={errors.disciplineViolationCount}
            >
              {numberInput('disciplineViolationCount')}
            </Field>
            <Field
              label={field('disciplineWindowMonths')}
              hint={hint('disciplineWindowMonths')}
              unit={unit.months}
              error={errors.disciplineWindowMonths}
            >
              {numberInput('disciplineWindowMonths')}
            </Field>
          </Group>

          {/* Hiệu lực và tự động phát hành */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-app flex min-w-0 flex-col gap-1.5">
              <span className="font-semibold">
                {t('roomUtility.effectiveFrom')} <span className="text-danger">*</span>
              </span>
              <span
                className={`${effectiveError ? 'border-danger' : 'border-app-border'} focus-within:border-primary flex h-10 rounded-md border`}
              >
                <span className="border-app-border bg-surface-muted text-app-muted grid w-10 shrink-0 place-items-center rounded-l-md border-r">
                  <CalendarDays size={16} aria-hidden="true" />
                </span>
                <DateTimePicker
                  required
                  disabled={busy}
                  value={form.effectiveFrom}
                  onChange={(value) => set('effectiveFrom', value)}
                  className="min-w-0 flex-1 [&_.form-input]:h-full [&_.form-input]:rounded-l-none [&_.form-input]:border-0 [&_.form-input]:shadow-none"
                />
              </span>
              {effectiveError && <span className="text-danger text-[12px]">{effectiveError}</span>}
              <span className="text-app-muted">{t('roomUtility.fieldHints.effectiveFrom')}</span>
            </label>
            <div className="flex items-start gap-3 pt-1 sm:pt-6">
              <button
                type="button"
                role="switch"
                aria-checked={form.automaticIssue}
                aria-labelledby="billing-automatic-label"
                disabled={busy}
                onClick={() => set('automaticIssue', !form.automaticIssue)}
                className={`focus-visible:ring-primary relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60 ${form.automaticIssue ? 'bg-primary' : 'bg-app-border'}`}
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
        </div>

        <aside className="min-w-0 space-y-4 xl:sticky xl:top-0">
          {/* Xem trước các mốc của một tháng mẫu */}
          <div className="border-primary/15 bg-secondary/10 rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-primary flex items-center gap-2 font-semibold">
                <Eye size={16} aria-hidden="true" />
                {t('roomUtility.schedulePreviewTitle')}
                {previewing && (
                  <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                )}
              </p>
              <label className="text-app flex items-center gap-2">
                {t('roomUtility.schedulePreviewMonth')}
                <input
                  type="month"
                  value={month}
                  onChange={(event) => event.target.value && setMonth(event.target.value)}
                  className="border-app-border bg-surface rounded border px-2 py-1"
                />
              </label>
            </div>
            <p className="text-app-muted mt-1">{t('roomUtility.schedulePreviewHint')}</p>
            {valid && previewRejected && (
              <p className="text-app-muted mt-2">{t('roomUtility.schedulePreviewInvalid')}</p>
            )}
            {preview && valid && !previewRejected && (
              <>
                <table className="mt-2 w-full">
                  <tbody>
                    {(
                      [
                        'closeAt',
                        'dueSoonAt',
                        'dueAt',
                        'firstDailyReminderAt',
                        'finalWarningAt',
                        'graceEndsAt',
                        'disciplineAt',
                      ] as const
                    ).map((key) => (
                      <tr key={key} className="border-app-border border-b last:border-0">
                        <td className="text-app py-1.5 pr-3">
                          {t(`roomUtility.schedulePreviewRows.${key}`)}
                        </td>
                        <td className="text-app py-1.5 text-right font-semibold whitespace-nowrap">
                          {date(preview[key])}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-app mt-2">
                  {t('roomUtility.schedulePaymentWindow', { days: preview.paymentDays })}
                </p>
              </>
            )}
          </div>

          <div className="border-primary/15 bg-secondary/10 flex items-start gap-3 rounded-lg border px-4 py-3">
            <Info size={22} className="text-primary mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-primary font-semibold">{t('roomUtility.timezoneTitle')}</p>
              <p className="text-app-muted mt-1">{t('roomUtility.timezoneHint')}</p>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setForm(base ? formOf(base) : { ...DEFAULTS })}
              className="inline-flex items-center justify-center gap-2"
            >
              <RotateCcw size={16} aria-hidden="true" />
              {t('roomUtility.resetConfiguration')}
            </Button>
            <Button
              type="submit"
              disabled={busy || !valid || !form.effectiveFrom || !!effectiveError}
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
          {items.length > 0 && (
            <details className="border-app-border text-app-muted border-t pt-3">
              <summary className="cursor-pointer">{t('roomUtility.configurationHistory')}</summary>
              <div className="mt-2 max-h-40 overflow-auto">
                {items.map((item) => {
                  const from = date(item.effectiveFrom)
                  return (
                    <p key={item.id} className="border-app-border border-b py-2 last:border-0">
                      {item.dueDayOfMonth === null
                        ? t('roomUtility.scheduleSummaryLegacy', {
                            day: dayLabel(item.closeDay),
                            hour: pad(item.closeHour),
                            days: item.paymentDays,
                            dueHour: pad(item.dueHour),
                            from,
                          })
                        : t('roomUtility.scheduleSummary', {
                            day: dayLabel(item.closeDay),
                            hour: pad(item.closeHour),
                            due: `${pad(item.dueHour)}:${pad(item.dueMinute)} ${dayLabel(item.dueDayOfMonth)}`,
                            grace: item.gracePeriodDays,
                            from,
                          })}{' '}
                      · {t(item.automaticIssue ? 'roomUtility.autoOn' : 'roomUtility.autoOff')}
                      <br />
                      {t('roomUtility.scheduleSummaryRules', {
                        dueSoon: item.dueSoonWarningHours,
                        daily: pad(item.dailyReminderHour),
                        final: item.finalWarningHoursBeforeGraceEnd,
                        suspension: t(
                          item.suspensionEnabled ? 'roomUtility.yes' : 'roomUtility.no',
                        ),
                        discipline: item.disciplineOverdueDays,
                        count: item.disciplineViolationCount,
                        months: item.disciplineWindowMonths,
                      })}
                    </p>
                  )
                })}
              </div>
            </details>
          )}
        </aside>
      </form>
    </section>
  )
}
