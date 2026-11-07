import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { daysUntil, formatDate } from '../../../common/utils/date'
import type { ResidencyRecordResponse, StudentDebtSummary } from '../../../common/types'
import type { HomeKeyDate } from '../utils/home-dates'
import { KEY_DATE_PATHS } from '../utils/key-date-paths'

type Props = {
  residence: ResidencyRecordResponse
  debts: StudentDebtSummary | null
  nextDate: HomeKeyDate | null
  now: Date
}

/**
 * Phần dưới thẻ chào của sinh viên đang ở (chỉ dùng chữ, không icon):
 * - Luôn có tiến độ lưu trú (đã ở bao nhiêu ngày, còn bao nhiêu ngày).
 * - Có khoản phí cần lo (quá hạn → sắp đến hạn → chờ thanh toán): một dòng nhắc kèm nút chính.
 * - Không có khoản phí: thay dòng nhắc bằng mốc thời gian tiếp theo.
 */
export function HomeNextStep({ residence, debts, nextDate, now }: Props) {
  const { t, i18n } = useTranslation()
  const money = (amount: number) =>
    `${new Intl.NumberFormat(i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN').format(amount)} đ`

  const reminder =
    debts && debts.overdueCount > 0
      ? {
          tone: 'danger',
          title: t('studentPortal.home.nextStep.overdue', {
            count: debts.overdueCount,
            amount: money(debts.overdueAmount),
          }),
          hint: t('studentPortal.home.nextStep.overdueHint'),
          action: t('studentPortal.home.nextStep.payNow'),
        }
      : debts && debts.dueSoonCount > 0
        ? {
            tone: 'warning',
            title: t('studentPortal.home.nextStep.dueSoon', {
              count: debts.dueSoonCount,
              amount: money(debts.dueSoonAmount),
            }),
            hint: t('studentPortal.home.nextStep.dueSoonHint'),
            action: t('studentPortal.home.nextStep.payNow'),
          }
        : debts && debts.outstandingCount > 0
          ? {
              tone: 'info',
              title: t('studentPortal.home.nextStep.outstanding', {
                count: debts.outstandingCount,
                amount: money(debts.outstandingAmount),
              }),
              hint: t('studentPortal.home.nextStep.outstandingHint'),
              action: t('studentPortal.home.nextStep.viewDebts'),
            }
          : null

  // Tiến độ lưu trú tính theo ngày (giờ Việt Nam), kẹp trong [0, tổng số ngày].
  const start = residence.stayStartDate ?? residence.effectiveDate
  const total =
    start && residence.expectedEndDate ? daysUntil(residence.expectedEndDate, start) : null
  const left = residence.expectedEndDate ? daysUntil(residence.expectedEndDate, now) : null
  const progress =
    total !== null && total > 0 && left !== null
      ? { total, left, elapsed: Math.min(total, Math.max(0, total - left)) }
      : null
  const nextLeft = nextDate ? daysUntil(nextDate.date, now) : null

  return (
    <div className="space-y-3">
      {progress && (
        <div>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-app-muted">
              {t('studentPortal.home.nextStep.stayElapsed', {
                // Ngày nhận phòng là ngày thứ 1.
                day: Math.min(progress.total, progress.elapsed + 1),
                total: progress.total,
              })}
            </span>
            <span className="text-app font-semibold">
              {progress.left > 0
                ? t('studentPortal.home.nextStep.stayLeft', { count: progress.left })
                : t('studentPortal.home.nextStep.stayEnded')}
            </span>
          </div>
          <div
            className="student-home-progress mt-2"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.elapsed}
            aria-label={t('studentPortal.home.stayPeriod')}
          >
            <span
              style={{
                width: `${Math.max(2, Math.round((progress.elapsed / progress.total) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {reminder ? (
        <div
          className={`student-home-next is-${reminder.tone}`}
          role={reminder.tone === 'danger' ? 'alert' : undefined}
        >
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">{reminder.title}</p>
            <p className="student-home-next-hint">{reminder.hint}</p>
          </div>
          <Link to={ROUTE_PATHS.studentDebts} className="student-home-cta student-home-next-cta">
            {reminder.action}
          </Link>
        </div>
      ) : (
        nextDate && (
          <div className="student-home-next-line">
            <p className="min-w-0 flex-1 text-sm">
              <span className="text-app-muted">{t('studentPortal.home.nextStep.next')} </span>
              <span className="text-app font-semibold">
                {t(`studentPortal.home.dates.${nextDate.kind}`)}
              </span>
              <span className="text-app-muted">
                {' · '}
                {formatDate(nextDate.date)}
                {nextLeft !== null &&
                  ` · ${
                    nextLeft <= 0
                      ? t('studentPortal.home.dates.today')
                      : t('studentPortal.home.dates.inDays', {
                          count: nextLeft,
                        }).toLocaleLowerCase()
                  }`}
              </span>
            </p>
            <Link to={KEY_DATE_PATHS[nextDate.path]} className="student-home-next-link">
              {t('studentPortal.home.nextStep.viewDetail')}
            </Link>
          </div>
        )
      )}
    </div>
  )
}
