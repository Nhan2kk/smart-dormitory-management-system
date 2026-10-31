import {
  AlarmClock,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Eye,
  Gavel,
  History,
  Hourglass,
  Info,
  LoaderCircle,
  LockKeyhole,
  RotateCcw,
  Settings,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, DateTimePicker } from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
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
 * Giá trị mặc định theo quy định KTX: chốt 00:00 ngày 01 (kỳ = trọn tháng trước), hạn 9 ngày sau ngày
 * chốt lúc 23:59 (hết ngày 10), chờ 5 ngày trước khi ghi lỗi (hết ngày 15), nhắc trước hạn 72 giờ, nhắc
 * nợ 08:00 mỗi ngày, cảnh báo cuối trước khi ghi lỗi 48 giờ, đề nghị kỷ luật khi quá hạn 30 ngày hoặc 3
 * lỗi trong 12 tháng. Trùng với RoomUtilityPolicy.DEFAULT ở backend.
 */
const DEFAULTS: Form = {
  closeDay: 1,
  closeHour: 0,
  paymentDays: 9,
  dueHour: 23,
  dueMinute: 59,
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
  paymentDays: [1, 28],
  dueHour: [0, 23],
  dueMinute: [0, 59],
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
 * Thời điểm hiệu lực để trống vì phiên bản mới phải có hiệu lực ở tương lai. Phiên bản cũ đặt hạn theo
 * ngày cố định trong tháng đã lưu sẵn số ngày từ chốt tới hạn (paymentDays) nên dùng luôn số đó.
 */
function formOf(s: RoomUtilitySchedule): Form {
  return {
    closeDay: s.closeDay,
    closeHour: s.closeHour,
    paymentDays: s.paymentDays,
    dueHour: s.dueHour,
    dueMinute: s.dueMinute,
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

const DAY_MS = 24 * 60 * 60 * 1000

/** Ngày chốt của một tháng; tháng ngắn hơn ngày đã chọn thì lấy ngày cuối tháng (giống backend). */
const closeDateOf = (year: number, month: number, day: number) =>
  Date.UTC(year, month, Math.min(day, new Date(Date.UTC(year, month + 1, 0)).getUTCDate()))

/**
 * Số ngày hạn đóng lớn nhất để hạn của mọi kỳ trong 12 tháng tới vẫn trước lần chốt kế tiếp. Hạn rơi
 * đúng ngày chốt kế tiếp chỉ hợp lệ khi giờ hết hạn sớm hơn giờ chốt. Trùng quy tắc kiểm tra ở backend.
 */
function maxPaymentDays(form: Form) {
  const dueBeforeClose = form.dueHour * 60 + form.dueMinute < form.closeHour * 60
  const now = new Date()
  let max = LIMITS.paymentDays[1]
  for (let i = 0; i < 12; i++) {
    const year = now.getFullYear()
    const month = now.getMonth() + i
    const gap =
      (closeDateOf(year, month + 1, form.closeDay) - closeDateOf(year, month, form.closeDay)) /
      DAY_MS
    max = Math.min(max, dueBeforeClose ? gap : gap - 1)
  }
  return max
}

/** Đổi ngày/giờ chốt hoặc giờ hết hạn có thể làm số ngày hạn đóng hiện tại thành bất hợp lý: kéo về mức tối đa. */
function withValidPaymentDays(form: Form): Form {
  const max = maxPaymentDays(form)
  return form.paymentDays > max ? { ...form, paymentDays: max } : form
}

/** Số giờ ngắn nhất từ lúc chốt tới hạn đóng: nhắc "sắp hết hạn" phải ngắn hơn khoảng này. */
const paymentWindowHours = (form: Form) =>
  form.paymentDays * 24 + (form.dueHour * 60 + form.dueMinute - form.closeHour * 60) / 60

/** Biểu tượng (i): rê chuột để xem câu giải thích, giữ form gọn trong một màn hình. */
function Hint({ text }: { text: string }) {
  return (
    <span
      title={text}
      className="text-app-muted hover:text-primary inline-flex shrink-0 cursor-help"
    >
      <Info size={13} aria-label={text} />
    </span>
  )
}

/**
 * Một nhóm cấu hình có tiêu đề và icon. Số cột theo bề rộng thực của nhóm (container query): hẹp thì
 * 1 cột, vừa thì 2 cột; nhóm có 3 ô (`wide`) lên 3 cột khi đủ rộng, để ô nào cũng đủ chỗ cho nhãn.
 */
function Group({
  icon: Icon,
  title,
  wide = false,
  children,
}: {
  icon: LucideIcon
  title: string
  wide?: boolean
  children: ReactNode
}) {
  return (
    <fieldset className="border-app-border min-w-0 rounded-lg border px-4 pt-1 pb-4">
      <legend className="text-app flex items-center gap-2 px-1 font-semibold">
        <Icon size={15} className="text-primary" aria-hidden="true" />
        {title}
      </legend>
      <div className="@container">
        <div
          className={`grid grid-cols-1 gap-x-4 gap-y-3 @sm:grid-cols-2 ${wide ? '@lg:grid-cols-3' : ''}`}
        >
          {children}
        </div>
      </div>
    </fieldset>
  )
}

/** Ô nhập có nhãn, đơn vị, câu giải thích (tooltip) và lỗi kiểm tra (nếu có). */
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
      {/* Nhãn dài được xuống dòng; ô nhập đẩy xuống đáy để các ô cùng hàng luôn thẳng nhau. */}
      <span className="font-medium leading-snug">
        {label} <span className="text-danger">*</span>{' '}
        <span className="inline-flex align-middle">
          <Hint text={hint} />
        </span>
      </span>
      <span
        className={`${error ? 'border-danger' : 'border-app-border'} focus-within:border-primary mt-auto flex h-10 shrink-0 overflow-hidden rounded-md border`}
      >
        {children}
        {unit && (
          <span className="border-app-border bg-surface-muted text-app-muted flex shrink-0 items-center border-l px-3">
            {unit}
          </span>
        )}
      </span>
      {error && <span className="text-danger text-[12px]">{error}</span>}
    </label>
  )
}

/** Công tắc bật/tắt có nhãn và tooltip giải thích. */
function Toggle({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  id: string
  label: string
  hint: string
  checked: boolean
  disabled: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`focus-visible:ring-primary relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60 ${checked ? 'bg-primary' : 'bg-app-border'}`}
      >
        <span
          className={`bg-surface h-5 w-5 rounded-full shadow-sm transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </button>
      <span id={id} className="text-app min-w-0 font-medium">
        {label}
      </span>
      <Hint text={hint} />
    </div>
  )
}

/** Hộp thoại xem lịch sử các phiên bản lịch chốt, mới nhất trước. */
function ScheduleHistoryDialog({
  items,
  onClose,
}: {
  items: RoomUtilitySchedule[]
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const date = (v: string) => formatVnDateTime(v, i18n.language)
  const dayLabel = (d: number | null) => (d === 31 ? t('roomUtility.lastDayOfMonth') : String(d))
  return (
    <DetailDialog title={t('roomUtility.configurationHistory')} onClose={onClose}>
      <div className="border-app-border bg-surface flex max-h-[80vh] w-full max-w-3xl min-h-0 flex-col overflow-hidden rounded-xl border text-[13px] shadow-xl">
        <div className="border-app-border flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4">
          <h2 className="text-app flex items-center gap-2 text-[18px] font-semibold">
            <History size={18} className="text-primary" aria-hidden="true" />
            {t('roomUtility.configurationHistory')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted hover:bg-surface-muted grid h-8 w-8 shrink-0 place-items-center rounded-full"
          >
            <X size={16} />
          </button>
        </div>
        <ol className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
          {items.map((item, index) => {
            const from = date(item.effectiveFrom)
            return (
              <li key={item.id} className="border-app-border border-b py-3 last:border-0">
                <p className="text-app flex flex-wrap items-center gap-2 font-semibold">
                  {from}
                  {index === 0 && (
                    <span className="soft-secondary rounded-full px-2 py-0.5 text-[11px]">
                      {t('roomUtility.latestVersion')}
                    </span>
                  )}
                  <span className="text-app-muted font-normal">
                    · {t(item.automaticIssue ? 'roomUtility.autoOn' : 'roomUtility.autoOff')}
                  </span>
                </p>
                <p className="text-app mt-1">
                  {item.dueDayOfMonth === null
                    ? t('roomUtility.scheduleSummaryLegacy', {
                        day: dayLabel(item.closeDay),
                        hour: pad(item.closeHour),
                        days: item.paymentDays,
                        dueTime: `${pad(item.dueHour)}:${pad(item.dueMinute)}`,
                        grace: item.gracePeriodDays,
                        from,
                      })
                    : t('roomUtility.scheduleSummary', {
                        day: dayLabel(item.closeDay),
                        hour: pad(item.closeHour),
                        due: `${pad(item.dueHour)}:${pad(item.dueMinute)} ${dayLabel(item.dueDayOfMonth)}`,
                        grace: item.gracePeriodDays,
                        from,
                      })}
                </p>
                <p className="text-app-muted mt-1">
                  {t('roomUtility.scheduleSummaryRules', {
                    dueSoon: item.dueSoonWarningHours,
                    daily: pad(item.dailyReminderHour),
                    final: item.finalWarningHoursBeforeGraceEnd,
                    suspension: t(item.suspensionEnabled ? 'roomUtility.yes' : 'roomUtility.no'),
                    discipline: item.disciplineOverdueDays,
                    count: item.disciplineViolationCount,
                    months: item.disciplineWindowMonths,
                  })}
                </p>
              </li>
            )
          })}
        </ol>
      </div>
    </DetailDialog>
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
  const [historyOpen, setHistoryOpen] = useState(false)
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
          setForm(withValidPaymentDays(latest ? formOf(latest) : DEFAULTS))
        })
        .catch(fail),
    [fail],
  )
  useEffect(() => {
    void load()
  }, [load])

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => withValidPaymentDays({ ...f, [key]: value }))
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
  const daySelect = (
    <select
      disabled={busy}
      value={form.closeDay}
      onChange={(event) => set('closeDay', Number(event.target.value))}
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

  // Chỉ cho chọn số ngày hạn đóng hợp lý: hạn luôn trước lần chốt kế tiếp ở mọi tháng.
  const maxDays = maxPaymentDays(form)
  const paymentDaysSelect = (
    <select
      disabled={busy}
      value={form.paymentDays}
      onChange={(event) => set('paymentDays', Number(event.target.value))}
      className="bg-surface text-app min-w-0 flex-1 px-3 font-medium outline-none disabled:opacity-60"
    >
      {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  )

  // Kiểm tra ngay trên form (trùng quy tắc backend) để báo lỗi trước khi gọi API.
  const errors = useMemo(() => {
    const out: Partial<Record<keyof Form, string>> = {}
    for (const [key, [min, max]] of Object.entries(LIMITS) as [NumberKey, [number, number]][])
      if (!Number.isInteger(form[key]) || form[key] < min || form[key] > max)
        out[key] = `${min} – ${max}`
    const window = Math.floor(paymentWindowHours(form))
    if (!out.dueSoonWarningHours && form.dueSoonWarningHours >= window)
      out.dueSoonWarningHours = t('roomUtility.scheduleErrors.dueSoon', { max: window })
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
  const field = (key: keyof Form) => t(`roomUtility.scheduleFields.${key}`)
  const hint = (key: keyof Form) => t(`roomUtility.scheduleFieldHints.${key}`)
  const unit = t('roomUtility.units', { returnObjects: true }) as Record<string, string>

  return (
    <section
      className="border-app-border bg-surface flex min-h-full flex-col rounded-xl border text-[13px] shadow-sm"
      aria-labelledby="billing-schedule-title"
    >
      {/* Nội dung co theo nhu cầu; thanh lưu luôn nằm dưới cùng màn hình. */}
      <form
        className="flex flex-1 flex-col"
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <div className="flex flex-1 flex-col gap-3 p-4">
          {/* Tiêu đề và phiên bản đang làm gốc của form */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="bg-secondary/15 text-primary grid h-8 w-8 shrink-0 place-items-center rounded-lg">
              <Settings size={18} aria-hidden="true" />
            </span>
            <h2 id="billing-schedule-title" className="text-app text-[14px] font-semibold">
              {t('roomUtility.schedule')}
            </h2>
            <span
              className={`${base && base.dueDayOfMonth !== null ? 'soft-warning' : 'soft-secondary'} inline-flex min-w-0 items-center gap-1.5 rounded-full px-3 py-1`}
            >
              <span className="truncate font-medium">
                {base
                  ? t('roomUtility.editingFrom', {
                      from: date(base.effectiveFrom),
                      state: t(
                        new Date(base.effectiveFrom).getTime() > openedAt
                          ? 'roomUtility.editingStates.upcoming'
                          : 'roomUtility.editingStates.current',
                      ),
                    })
                  : t('roomUtility.editingDefaults')}
              </span>
              {base && (
                <Hint
                  text={[
                    t('roomUtility.editingHint'),
                    base.dueDayOfMonth !== null ? t('roomUtility.editingLegacyDue') : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                />
              )}
            </span>
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => setHistoryOpen(true)}
              className="border-app-border text-app hover:bg-surface-muted ml-auto inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-medium disabled:opacity-50"
            >
              <History size={15} className="text-primary" aria-hidden="true" />
              {t('roomUtility.configurationHistory')}
              {items.length > 0 && ` (${items.length})`}
            </button>
          </div>

          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
            {/* Sáu nhóm chia đều 2 cột, co theo nội dung; nhóm cùng hàng cao bằng nhau */}
            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
              <Group icon={CalendarDays} title={t('roomUtility.scheduleGroups.close')}>
                <Field label={field('closeDay')} hint={hint('closeDay')}>
                  {daySelect}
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
                  label={field('paymentDays')}
                  hint={t('roomUtility.scheduleFieldHints.paymentDays', { max: maxDays })}
                  unit={unit.afterClose}
                  error={errors.paymentDays}
                >
                  {paymentDaysSelect}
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
                      setForm((f) =>
                        withValidPaymentDays({ ...f, dueHour: h || 0, dueMinute: m || 0 }),
                      )
                    }}
                    className="bg-surface text-app min-w-0 flex-1 px-3 font-medium outline-none disabled:opacity-60"
                  />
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
                <div className="col-span-full">
                  <Toggle
                    id="billing-suspension-label"
                    label={field('suspensionEnabled')}
                    hint={hint('suspensionEnabled')}
                    checked={form.suspensionEnabled}
                    disabled={busy}
                    onChange={(value) => set('suspensionEnabled', value)}
                  />
                </div>
              </Group>

              <Group icon={Gavel} title={t('roomUtility.scheduleGroups.discipline')} wide>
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

              <Group icon={CalendarClock} title={t('roomUtility.scheduleGroups.apply')}>
                <label className="text-app flex min-w-0 flex-col gap-1 col-span-full">
                  <span className="flex items-center gap-1 font-medium">
                    {t('roomUtility.effectiveFrom')} <span className="text-danger">*</span>
                    <Hint text={t('roomUtility.fieldHints.effectiveFrom')} />
                  </span>
                  {/* DateTimePicker đã có viền và icon lịch riêng, không bọc thêm khung. */}
                  <DateTimePicker
                    required
                    disabled={busy}
                    value={form.effectiveFrom}
                    onChange={(value) => set('effectiveFrom', value)}
                    className={`h-10 rounded-md ${effectiveError ? 'border-danger!' : ''}`}
                  />
                  {effectiveError && (
                    <span className="text-danger text-[12px]">{effectiveError}</span>
                  )}
                </label>
                <div className="col-span-full">
                  <Toggle
                    id="billing-automatic-label"
                    label={t('roomUtility.automaticIssue')}
                    hint={t('roomUtility.fieldHints.automaticIssue')}
                    checked={form.automaticIssue}
                    disabled={busy}
                    onChange={(value) => set('automaticIssue', value)}
                  />
                </div>
              </Group>
            </div>

            {/* Xem trước các mốc của một tháng mẫu */}
            <div className="border-primary/15 bg-secondary/10 flex flex-col rounded-lg border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-primary flex items-center gap-2 font-semibold">
                  <Eye size={16} aria-hidden="true" />
                  {t('roomUtility.schedulePreviewTitle')}
                  <Hint text={t('roomUtility.schedulePreviewHint')} />
                  {previewing && (
                    <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
                  )}
                </p>
                <input
                  type="month"
                  value={month}
                  aria-label={t('roomUtility.schedulePreviewMonth')}
                  title={t('roomUtility.schedulePreviewMonth')}
                  onChange={(event) => event.target.value && setMonth(event.target.value)}
                  className="border-app-border bg-surface rounded border px-2 py-1"
                />
              </div>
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
          </div>
        </div>

        <div className="border-app-border bg-surface sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t px-4 py-3">
          <p className="text-app-muted flex min-w-0 flex-1 items-center gap-2">
            <Info size={15} className="text-primary shrink-0" aria-hidden="true" />
            <span>
              <span className="text-app font-medium">{t('roomUtility.timezoneTitle')}.</span>{' '}
              {t('roomUtility.timezoneHint')}
            </span>
          </p>
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setForm(withValidPaymentDays(base ? formOf(base) : { ...DEFAULTS }))}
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
        </div>
      </form>
      {historyOpen && <ScheduleHistoryDialog items={items} onClose={() => setHistoryOpen(false)} />}
    </section>
  )
}
