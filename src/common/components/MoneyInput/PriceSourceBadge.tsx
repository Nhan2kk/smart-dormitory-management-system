import { useTranslation } from 'react-i18next'
import type { FacilityPriceSource } from '../../types'
import { formatDateTime } from '../../utils/date'

/** Nhãn nguồn giá đang áp dụng (Theo tòa / Theo tầng / Giá riêng) kèm thời điểm giá đổi lần cuối. */
export function PriceSourceBadge({
  source,
  updatedAt,
}: {
  source?: FacilityPriceSource
  updatedAt?: string | null
}) {
  const { t } = useTranslation()
  if (!source && !updatedAt) return null
  return (
    <div className="flex flex-col items-end gap-0.5">
      {source && (
        <span
          className={[
            'rounded-full px-2 py-0.5 text-[11px] font-medium',
            source === 'room' || source === 'floor'
              ? 'bg-primary/10 text-primary'
              : 'bg-surface-muted text-app-muted',
          ].join(' ')}
        >
          {t(`facilities.priceSource.${source}`)}
        </span>
      )}
      {updatedAt && (
        <span className="text-[11px] font-normal text-app-muted">
          {t('facilities.priceSource.updatedAt', { time: formatDateTime(updatedAt) })}
        </span>
      )}
    </div>
  )
}
