import { BellRing, BookOpenText, CalendarClock, Hourglass, Lock, Megaphone, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Skeleton } from '../../../common/components/Motion'
import type { RoomUtilityPolicy } from '../../../common/types'
import { formatMonth, formatVnDateTime } from '../utils/bill-stage'

/** Các mốc quy định lấy từ cấu hình thật; chưa có cấu hình thì dùng mặc định giống backend. */
function rulesOf(policy: RoomUtilityPolicy) {
  const s = policy.schedule
  return {
    dueSoonHours: s?.dueSoonWarningHours ?? 72,
    dailyHour: s?.dailyReminderHour ?? 8,
    grace: s?.gracePeriodDays ?? 5,
    suspension: s?.suspensionEnabled ?? true,
    disciplineDays: s?.disciplineOverdueDays ?? 30,
    count: s?.disciplineViolationCount ?? 3,
    months: s?.disciplineWindowMonths ?? 12,
  }
}

/**
 * Quy định đóng tiền điện nước đang áp dụng, viết thành câu với ngày giờ cụ thể của kỳ hiện tại.
 * Các con số lấy từ cấu hình thật (API /policy), không viết cứng.
 *
 * - `variant="button"`: nút "Quy định" mở hộp thoại đầy đủ.
 * - `variant="card"`: thẻ nhỏ tóm tắt 5 mốc chính (chốt số, hạn đóng, nhắc trước hạn, nhắc
 *   nợ, sau quá hạn) kèm nút "Xem đầy đủ" (kỷ luật xem trong hộp thoại đầy đủ). `policy` = null nghĩa là đang tải: giữ nguyên khung, giá trị hiện skeleton.
 */
export function RoomUtilityPolicyPanel({
  policy,
  variant = 'button',
  className = '',
}: {
  policy: RoomUtilityPolicy | null
  variant?: 'button' | 'card'
  className?: string
}) {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const returnFocus = trigger.current
    dialog.current?.querySelector<HTMLButtonElement>('button')?.focus()
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
      }
      if (event.key !== 'Tab') return
      const buttons = [
        ...(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []),
      ]
      const first = buttons[0]
      const last = buttons.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', keyDown)
    return () => {
      document.removeEventListener('keydown', keyDown)
      returnFocus?.focus()
    }
  }, [open])
  const time = (value: string) => formatVnDateTime(value, i18n.language)
  const rules = policy ? rulesOf(policy) : null
  const e = policy?.example

  const items =
    policy && rules && e
      ? [
          t('roomUtility.policyRules.close', { time: time(e.closeAt) }),
          t('roomUtility.policyRules.due', { time: time(e.dueAt) }),
          t('roomUtility.policyRules.share'),
          t('roomUtility.policyRules.dueSoon', {
            time: time(e.dueSoonAt),
            hours: rules.dueSoonHours,
          }),
          t('roomUtility.policyRules.daily', { hour: String(rules.dailyHour).padStart(2, '0') }),
          t('roomUtility.policyRules.grace', { days: rules.grace, time: time(e.graceEndsAt) }),
          t('roomUtility.policyRules.violation', { days: rules.grace }),
          ...(rules.suspension ? [t('roomUtility.policyRules.suspension')] : []),
          t('roomUtility.policyRules.discipline', {
            days: rules.disciplineDays,
            time: time(e.disciplineAt),
            count: rules.count,
            months: rules.months,
          }),
        ]
      : []

  const dialogNode =
    open &&
    policy &&
    e &&
    createPortal(
      <div
        className="mobile-overlay fixed inset-0 z-[80] grid place-items-center p-3 sm:p-5"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false)
        }}
      >
        <div
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="border-app-border bg-surface text-app flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border shadow-xl"
        >
          <header className="border-app-border flex items-center justify-between gap-3 border-b px-4 py-3">
            <h2 id={titleId} className="flex items-center gap-2 font-semibold">
              <BookOpenText size={18} />
              {t('roomUtility.policyTitle')}
            </h2>
            <button
              type="button"
              aria-label={t('common.close')}
              onClick={() => setOpen(false)}
              className="focus-token hover:bg-surface-muted rounded-lg p-2"
            >
              <X size={20} />
            </button>
          </header>
          <div className="overflow-y-auto p-4 text-sm leading-relaxed">
            {!policy.schedule && (
              <p className="text-app-muted mb-2">{t('roomUtility.policyNoSchedule')}</p>
            )}
            <p className="text-app-muted">
              {t('roomUtility.policyExample', { month: formatMonth(e.month, i18n.language) })}
            </p>
            <ol className="mt-3 list-decimal space-y-3 pl-5">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>,
      document.body,
    )

  if (variant === 'button') {
    if (!policy) return null
    return (
      <>
        <button
          ref={trigger}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          title={t('roomUtility.policyTitle')}
          className="border-app-border text-primary focus-token inline-flex w-fit flex-none items-center justify-center self-center rounded-lg border px-2.5 py-1.5 text-[13px] leading-5 font-medium whitespace-nowrap"
        >
          {t('roomUtility.policyButton')}
        </button>
        {dialogNode}
      </>
    )
  }

  // Thẻ tóm tắt: luôn 5 dòng cố định để khung không đổi cỡ giữa lúc tải và lúc có dữ liệu.
  const rows = [
    { key: 'close', icon: Lock, value: e && time(e.closeAt) },
    { key: 'due', icon: CalendarClock, value: e && time(e.dueAt) },
    {
      key: 'dueSoon',
      icon: BellRing,
      value:
        e &&
        rules &&
        t('roomUtility.policyCard.dueSoonValue', {
          hours: rules.dueSoonHours,
          time: time(e.dueSoonAt),
        }),
    },
    {
      key: 'daily',
      icon: Megaphone,
      value:
        rules &&
        t('roomUtility.policyCard.dailyValue', {
          hour: String(rules.dailyHour).padStart(2, '0'),
        }),
    },
    {
      key: 'afterDue',
      icon: Hourglass,
      value:
        e &&
        rules &&
        t('roomUtility.policyCard.afterDueValue', { days: rules.grace, time: time(e.graceEndsAt) }),
    },
  ] as const
  return (
    <section
      aria-busy={!policy}
      className={`border-app-border bg-surface flex flex-col overflow-hidden rounded-xl border ${className}`}
    >
      <header className="border-app-border flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
        <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
          {t('roomUtility.policyCard.title')}
        </h2>
        <button
          ref={trigger}
          type="button"
          disabled={!policy}
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="text-primary focus-token rounded-md px-1.5 py-0.5 text-[12px] font-medium hover:underline disabled:opacity-50"
        >
          {t('roomUtility.policyCard.viewAll')}
        </button>
      </header>
      <dl className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 py-2.5 text-[12px]">
        {rows.map(({ key, icon: Icon, value }) => (
          <div key={key} className="flex items-start gap-2">
            <Icon size={14} className="text-app-muted mt-0.5 shrink-0" aria-hidden="true" />
            <dt className="text-app-muted w-24 shrink-0">{t(`roomUtility.policyCard.${key}`)}</dt>
            <dd className="text-app min-w-0 flex-1 font-medium">
              {value || <Skeleton className="mt-0.5 h-3 w-4/5" />}
            </dd>
          </div>
        ))}
      </dl>
      {dialogNode}
    </section>
  )
}
