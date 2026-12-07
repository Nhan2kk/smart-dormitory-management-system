import type { LucideIcon } from 'lucide-react'
import { CardWaves } from '../../../common/components/StatCard/CardWaves'
import type { StatCardTone } from '../../../common/types'
import '../../../common/components/Motion/motion.css'

type KpiTrend = {
  /** Phần trăm thay đổi, có dấu. */
  value: number
  label: string
  /** false khi tăng là xấu (vd. công nợ). */
  positiveIsGood?: boolean
}

type KpiNote = {
  text: string
  /** Hiện dạng nhãn nổi bật (pill) thay vì chữ thường. */
  highlight?: boolean
}

type DashboardKpiCardProps = {
  label: string
  value: string
  icon: LucideIcon
  tone?: StatCardTone
  trend?: KpiTrend
  note?: KpiNote
  loading?: boolean
}

/** Tam giác đặc chỉ hướng tăng / giảm. */
function TrendArrow({ up }: { up: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 8"
      className={`h-2 w-2.5 shrink-0 ${up ? '' : 'rotate-180'}`}
    >
      <path d="M5 0 10 8H0Z" fill="currentColor" />
    </svg>
  )
}

/** Thẻ chỉ số trên dashboard admin: icon tròn, nhãn, giá trị lớn, dòng so sánh và mảng màu trang trí ở góc. */
export function DashboardKpiCard({
  label,
  value,
  icon: Icon,
  tone = 'primary',
  trend,
  note,
  loading = false,
}: DashboardKpiCardProps) {
  const trendGood =
    trend && trend.value !== 0 ? trend.value > 0 === (trend.positiveIsGood ?? true) : undefined
  const trendClass =
    trendGood === undefined ? 'text-app-muted' : trendGood ? 'text-success' : 'text-danger'

  return (
    <article
      className={`dashboard-kpi stat-tone-${tone} relative isolate flex h-full min-w-0 items-center gap-3.5 overflow-hidden rounded-2xl px-4 py-3.5`}
    >
            <CardWaves />
      <span className="dashboard-kpi-icon grid h-12 w-12 shrink-0 place-items-center rounded-full">
        <Icon size={22} strokeWidth={1.9} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-app truncate text-[13px] font-medium">{label}</span>
        {loading ? (
          <span aria-hidden="true" className="mt-0.5 flex">
            <span className="motion-skeleton text-[24px] leading-tight font-bold text-transparent select-none">
              000.000
            </span>
          </span>
        ) : (
          <strong className="text-app mt-0.5 truncate text-[24px] leading-tight font-bold tracking-tight">
            {value}
          </strong>
        )}
        <div className="mt-1 flex min-h-5 min-w-0 items-center text-[12px]">
          {loading ? (
            <span
              aria-hidden="true"
              className="motion-skeleton rounded-full px-2 text-transparent select-none"
            >
              +0,0% so với kỳ trước
            </span>
          ) : trend ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={`flex shrink-0 items-center gap-1 font-semibold ${trendClass}`}>
                {trend.value !== 0 && <TrendArrow up={trend.value > 0} />}
                {trend.value > 0 ? '+' : ''}
                {trend.value}%
              </span>
              <span className="text-app-muted truncate">{trend.label}</span>
            </span>
          ) : note ? (
            note.highlight ? (
              <span className="dashboard-kpi-pill truncate rounded-full px-2.5 py-0.5 font-medium">
                {note.text}
              </span>
            ) : (
              <span className="text-app-muted truncate">{note.text}</span>
            )
          ) : null}
        </div>
      </div>
    </article>
  )
}
