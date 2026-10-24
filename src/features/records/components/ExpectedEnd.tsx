import { CalendarClock } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatDate } from '../../../common/utils/date'
import type { ResidencyRecordResponse } from '../../../common/types'
import { formatYmd } from '../../../common/utils/stayTerm'

/** Ngày kết thúc lưu trú dự kiến (ngày thanh toán đăng ký + thời hạn đăng ký) và số ngày còn lại. */
export function ExpectedEnd({
  date,
  period,
  stayStartDate,
}: {
  date: string
  period: ResidencyRecordResponse['pricingPeriod']
  /** Có giá trị với lần ở theo kỳ lưu trú: ngày hết hạn ở = ngày kết thúc kỳ. */
  stayStartDate?: string | null
}) {
  const { t } = useTranslation()
  const [now] = useState(() => Date.now())
  const daysLeft = Math.ceil((new Date(date).getTime() - now) / 86_400_000)
  return (
    <div className="soft-primary flex flex-wrap items-center justify-between gap-2 rounded-lg p-3">
      <div className="flex min-w-0 items-start gap-2">
        <CalendarClock size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <span className="block text-xs">{t('records.student.expectedEnd')}</span>
          <strong className="text-sm">{formatDate(new Date(date))}</strong>
          <span className="mt-0.5 block text-xs opacity-80">
            {t(stayStartDate ? 'records.student.termEndHint' : 'records.student.expectedEndHint')}
          </span>
        </div>
      </div>
      <div className="text-right text-xs">
        {period ? (
          <span className="block">
            {t('records.student.stayPeriod')}: {t(`records.table.periods.${period}`)}
          </span>
        ) : stayStartDate ? (
          <span className="block">
            {t('records.student.stayTerm')}: {formatYmd(stayStartDate)} –{' '}
            {formatDate(new Date(date))}
          </span>
        ) : null}
        <strong className="text-sm">
          {daysLeft >= 0
            ? t('records.student.daysLeft', { count: daysLeft })
            : t('records.student.ended')}
        </strong>
      </div>
    </div>
  )
}
