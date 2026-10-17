import { BookOpenText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { RoomUtilityPolicy } from '../../../common/types'
import { formatMonth, formatVnDateTime } from '../utils/bill-stage'

/**
 * Quy định đóng tiền điện nước đang áp dụng, viết thành câu với ngày giờ cụ thể của kỳ hiện tại.
 * Các con số lấy từ cấu hình thật (API /policy), không viết cứng.
 */
export function RoomUtilityPolicyPanel({ policy }: { policy: RoomUtilityPolicy }) {
  const { t, i18n } = useTranslation()
  const e = policy.example
  const s = policy.schedule
  const time = (v: string) => formatVnDateTime(v, i18n.language)
  // Cấu hình chưa có thì dùng mặc định trùng với backend (RoomUtilityPolicy.DEFAULT).
  const rules = {
    dueSoonHours: s?.dueSoonWarningHours ?? 72,
    dailyHour: s?.dailyReminderHour ?? 8,
    grace: s?.gracePeriodDays ?? 5,
    suspension: s?.suspensionEnabled ?? true,
    disciplineDays: s?.disciplineOverdueDays ?? 30,
    count: s?.disciplineViolationCount ?? 3,
    months: s?.disciplineWindowMonths ?? 12,
  }
  const items = [
    t('roomUtility.policyRules.close', { time: time(e.closeAt) }),
    t('roomUtility.policyRules.due', { time: time(e.dueAt) }),
    t('roomUtility.policyRules.share'),
    t('roomUtility.policyRules.dueSoon', { time: time(e.dueSoonAt), hours: rules.dueSoonHours }),
    t('roomUtility.policyRules.daily', { hour: String(rules.dailyHour).padStart(2, '0') }),
    t('roomUtility.policyRules.grace', { days: rules.grace, time: time(e.graceEndsAt) }),
    t('roomUtility.policyRules.violation'),
    ...(rules.suspension ? [t('roomUtility.policyRules.suspension')] : []),
    t('roomUtility.policyRules.discipline', {
      days: rules.disciplineDays,
      time: time(e.disciplineAt),
      count: rules.count,
      months: rules.months,
    }),
  ]
  return (
    <details className="border-app-border bg-surface shrink-0 rounded-xl border p-3 text-[13px]">
      <summary className="text-app flex cursor-pointer items-center gap-2 font-semibold">
        <BookOpenText size={16} aria-hidden="true" />
        {t('roomUtility.policyTitle')}
      </summary>
      {!s && <p className="text-app-muted mt-2">{t('roomUtility.policyNoSchedule')}</p>}
      <p className="text-app-muted mt-2">
        {t('roomUtility.policyExample', { month: formatMonth(e.month, i18n.language) })}
      </p>
      <ol className="text-app mt-1 list-decimal space-y-1 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    </details>
  )
}
