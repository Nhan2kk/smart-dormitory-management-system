import {
  AlarmClock,
  CalendarClock,
  CalendarDays,
  Eye,
  History,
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
type NumberKey = 'closeDay' | 'dueDay' | 'lateDays' | 'reminderDays'

/** Mặc định: chốt ngày 01, thanh toán tới ngày 10, được đóng trễ 5 ngày, nhắc trước 3 ngày (= backend). */
const DEFAULTS: Form = {
  closeDay: 1,
  dueDay: 10,
  lateDays: 5,
  reminderDays: 3,
  automaticIssue: false,
  effectiveFrom: '',
}

/** Giới hạn từng ô, trùng với kiểm tra @Min/@Max ở backend (ScheduleInput). */
const LIMITS: Record<NumberKey, [number, number]> = {
  closeDay: [1, 28],
  dueDay: [1, 28],
  lateDays: [0, 15],
  reminderDays: [1, 10],
}

/** Đưa phiên bản đã lưu vào form; thời điểm hiệu lực để trống vì phiên bản mới phải ở tương lai. */
function formOf(s: RoomUtilitySchedule): Form {
  return {
    closeDay: s.closeDay,
    dueDay: s.dueDay,
    lateDays: s.lateDays,
    reminderDays: s.reminderDays,
    automaticIssue: s.automaticIssue,
    effectiveFrom: '',
  }
}

const currentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/** Ngày thanh toán không sau ngày chốt thì thuộc tháng sau. */
const dueInNextMonth = (f: { closeDay: number; dueDay: number }) => f.dueDay <= f.closeDay

/** Số ngày ít nhất từ ngày chốt tới ngày thanh toán (tháng 2 có 28 ngày). Trùng quy tắc backend. */
const shortestPaymentDays = (f: Form) =>
  dueInNextMonth(f) ? 28 - f.closeDay + f.dueDay : f.dueDay - f.closeDay

/** Thời gian được đóng trễ phải kết thúc trước ngày chốt kỳ sau (xét tháng ngắn nhất). */
const lateEndsBeforeNextClose = (f: Form) =>
  dueInNextMonth(f) ? f.dueDay + f.lateDays < f.closeDay : f.dueDay + f.lateDays < 28 + f.closeDay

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

/** Ô nhập có nhãn, đơn vị và câu giải thích (tooltip). Lỗi kiểm tra báo bằng toast khi lưu. */
function Field({
  label,
  hint,
  unit,
  children,
}: {
  label: string
  hint: string
  unit?: string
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
        className={`border-app-border focus-within:border-primary mt-auto flex h-10 shrink-0 overflow-hidden rounded-md border`}
      >
        {children}
        {unit && (
          <span className="border-app-border bg-surface-muted text-app-muted flex shrink-0 items-center border-l px-3">
            {unit}
          </span>
        )}
      </span>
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
          {items.map((item, index) => (
            <li key={item.id} className="border-app-border border-b py-3 last:border-0">
              <p className="text-app flex flex-wrap items-center gap-2 font-semibold">
                {date(item.effectiveFrom)}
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
                {t(
                  dueInNextMonth(item)
                    ? 'roomUtility.scheduleSummaryNextMonth'
                    : 'roomUtility.scheduleSummary',
                  {
                    close: item.closeDay,
                    due: item.dueDay,
                    late: item.lateDays,
                    remind: item.reminderDays,
                  },
                )}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </DetailDialog>
  )
}

/**
 * Cấu hình lịch chốt và thanh toán điện nước: ngày chốt, ngày thanh toán, số ngày được đóng trễ, số
 * ngày nhắc trước hạn và tự động phát hành. Bảng "Xem trước các mốc" tính lại khi sửa ô (gọi API
 * preview) để BQL thấy chính xác ngày giờ từng mốc trước khi lưu.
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
  const daySelect = (key: 'closeDay' | 'dueDay') => (
    <select
      disabled={busy}
      value={form[key]}
      onChange={(event) => set(key, Number(event.target.value))}
      className="bg-surface text-app min-w-0 flex-1 px-3 font-medium outline-none disabled:opacity-60"
    >
      {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  )
  const numberInput = (key: 'lateDays' | 'reminderDays') => (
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

  // Kiểm tra ngay trên form (trùng quy tắc backend) để báo lỗi trước khi gọi API.
  const errors = useMemo(() => {
    const out: Partial<Record<NumberKey, string>> = {}
    for (const [key, [min, max]] of Object.entries(LIMITS) as [NumberKey, [number, number]][])
      if (!Number.isInteger(form[key]) || form[key] < min || form[key] > max)
        out[key] = t('roomUtility.scheduleErrors.range', {
          field: t(`roomUtility.scheduleFields.${key}`),
          min,
          max,
        })
    if (!out.dueDay && form.dueDay === form.closeDay)
      out.dueDay = t('roomUtility.scheduleErrors.sameDay')
    const shortest = shortestPaymentDays(form)
    if (!out.reminderDays && !out.dueDay && form.reminderDays >= shortest)
      out.reminderDays = t('roomUtility.scheduleErrors.reminder', { max: shortest })
    if (!out.lateDays && !out.dueDay && !lateEndsBeforeNextClose(form))
      out.lateDays = t('roomUtility.scheduleErrors.late')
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
    // Lỗi kiểm tra báo bằng toast phía trên, không hiện dưới từng ô.
    const problem =
      Object.values(errors)[0] ??
      (!form.effectiveFrom ? t('roomUtility.scheduleErrors.effectiveFromRequired') : effectiveError)
    if (problem) {
      notify(problem, 'error')
      return
    }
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
  const field = (key: NumberKey) => t(`roomUtility.scheduleFields.${key}`)
  const hint = (key: NumberKey) => t(`roomUtility.scheduleFieldHints.${key}`)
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
            <span className="soft-secondary inline-flex min-w-0 items-center gap-1.5 rounded-full px-3 py-1">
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
              {base && <Hint text={t('roomUtility.editingHint')} />}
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
            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
              <Group icon={CalendarDays} title={t('roomUtility.scheduleGroups.dates')}>
                <Field
                  label={field('closeDay')}
                  hint={hint('closeDay')}
                  unit={unit.closeTime}
                >
                  {daySelect('closeDay')}
                </Field>
                <Field
                  label={field('dueDay')}
                  hint={hint('dueDay')}
                  unit={dueInNextMonth(form) ? unit.dueTimeNextMonth : unit.dueTime}
                >
                  {daySelect('dueDay')}
                </Field>
              </Group>

              <Group icon={AlarmClock} title={t('roomUtility.scheduleGroups.reminder')}>
                <Field
                  label={field('reminderDays')}
                  hint={hint('reminderDays')}
                  unit={unit.day}
                >
                  {numberInput('reminderDays')}
                </Field>
                <Field
                  label={field('lateDays')}
                  hint={hint('lateDays')}
                  unit={unit.day}
                >
                  {numberInput('lateDays')}
                </Field>
              </Group>

              <Group icon={CalendarClock} title={t('roomUtility.scheduleGroups.apply')}>
                <label className="text-app col-span-full flex min-w-0 flex-col gap-1">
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
                    className="h-10 rounded-md"
                  />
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
              {(!valid || previewRejected) && (
                <p className="text-app-muted mt-2">{t('roomUtility.schedulePreviewInvalid')}</p>
              )}
              {preview && valid && !previewRejected && (
                <table className="mt-2 w-full">
                  <tbody>
                    {(['closeAt', 'reminderAt', 'dueAt', 'lateUntil'] as const).map((key) => (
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
              onClick={() => setForm(base ? formOf(base) : { ...DEFAULTS })}
              className="inline-flex items-center justify-center gap-2"
            >
              <RotateCcw size={16} aria-hidden="true" />
              {t('roomUtility.resetConfiguration')}
            </Button>
            <Button
              type="submit"
              disabled={busy}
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
