import { CheckCircle2, Circle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { RoomUtilityBill } from '../../../common/types'
import { motionIndex } from '../../../common/components/Motion'
import { formatVnDateTime } from '../utils/bill-stage'

/**
 * Dòng thời gian các mốc của hóa đơn: mỗi mốc ghi ngày giờ cụ thể (giờ Việt Nam), đã qua hay sắp tới,
 * và hậu quả nếu phòng vẫn chưa đóng khi tới mốc. Mốc tiếp theo được tô đậm.
 */
export function BillTimeline({
  bill,
  animate = false,
}: {
  bill: RoomUtilityBill
  animate?: boolean
}) {
  const { t, i18n } = useTranslation()
  const paid = bill.status === 'PAID'
  return (
    <ol className="space-y-0" aria-label={t('roomUtility.milestonesTitle')}>
      {bill.milestones.map((m, index) => {
        const isNext = !paid && bill.nextMilestone?.key === m.key
        const consequence =
          m.key === 'GRACE_END' && bill.suspensionEnabled
            ? t('roomUtility.milestoneConsequences.GRACE_END_SUSPENSION')
            : t(`roomUtility.milestoneConsequences.${m.key}`)
        return (
          <li
            key={m.key}
            className={`${animate ? 'motion-rise' : ''} flex gap-3`}
            style={animate ? motionIndex(index) : undefined}
          >
            <div className="flex flex-col items-center">
              <span
                className={
                  animate
                    ? `motion-node-pop ${isNext ? 'motion-next-ring text-primary' : ''}`
                    : undefined
                }
              >
                {m.reached ? (
                  <CheckCircle2 size={18} className="text-app-muted shrink-0" aria-hidden="true" />
                ) : (
                  <Circle
                    size={18}
                    className={`${isNext ? 'text-primary' : 'text-app-border'} shrink-0`}
                    aria-hidden="true"
                  />
                )}
              </span>
              {index < bill.milestones.length - 1 && (
                <span
                  className={`${animate && m.reached ? 'motion-line-fill bg-primary/50' : 'bg-app-border'} my-1 w-px flex-1`}
                  aria-hidden="true"
                />
              )}
            </div>
            <div
              className={`mb-3 min-w-0 flex-1 rounded-lg px-3 py-2 ${isNext ? 'soft-primary' : ''}`}
            >
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <span className={`text-app font-semibold ${m.reached ? 'opacity-70' : ''}`}>
                  {t(`roomUtility.milestones.${m.key}`)}
                </span>
                <span className="text-app-muted text-[12px] whitespace-nowrap">
                  {formatVnDateTime(m.at, i18n.language)} ·{' '}
                  {t(m.reached ? 'roomUtility.reachedLabel' : 'roomUtility.upcomingLabel')}
                </span>
              </p>
              <p className="text-app-muted mt-0.5">{consequence}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
