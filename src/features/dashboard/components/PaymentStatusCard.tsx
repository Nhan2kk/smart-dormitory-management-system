import { useTranslation } from 'react-i18next'
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  type TooltipValueType,
} from 'recharts'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { AdminDashboardPayments } from '../../../common/types'
import { formatMoney, formatMoneyShort, toIntlLocale } from '../utils/format'
import { DashboardCard } from './DashboardCard'

const SEGMENTS = [
  { key: 'paid', fill: 'fill-primary', dot: 'bg-primary' },
  { key: 'pending', fill: 'fill-primary/35', dot: 'bg-primary/35' },
  { key: 'overdue', fill: 'fill-danger', dot: 'bg-danger' },
] as const

type PaymentStatusCardProps = {
  payments: AdminDashboardPayments
  className?: string
}

/** Cơ cấu thu tiền trong kỳ: đã thu / chờ thanh toán / quá hạn. */
export function PaymentStatusCard({ payments, className }: PaymentStatusCardProps) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage)
  const total = payments.paid + payments.pending + payments.overdue
  const data = SEGMENTS.map((segment) => ({ ...segment, value: payments[segment.key] }))
  const percent = (value: number) =>
    `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(total ? (value / total) * 100 : 0)}%`

  const renderTooltip = ({
    active,
    payload,
  }: TooltipContentProps<TooltipValueType, string | number>) => {
    const item = active ? (payload?.[0]?.payload as (typeof data)[number] | undefined) : undefined
    if (!item) return null
    return (
      <div className="bg-surface shadow-card-hover rounded-xl px-3 py-2 text-[13px]">
        <p className="text-app-muted flex items-center gap-1.5">
          <span className={`h-2 w-2 rounded-full ${item.dot}`} />
          {t(`dashboard.admin.payments.${item.key}`)}
        </p>
        <p className="text-app font-semibold">{formatMoney(item.value, locale, t)}</p>
      </div>
    )
  }

  return (
    <DashboardCard
      title={t('dashboard.admin.payments.title')}
      action={{ to: ROUTE_PATHS.payments, label: t('dashboard.viewAll') }}
      className={className}
    >
      <div className="flex h-full min-h-[180px] items-center gap-4 xl:min-h-0">
        <div className="relative aspect-square h-full max-h-40 min-h-0 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="key"
                innerRadius="74%"
                outerRadius="100%"
                paddingAngle={2}
                cornerRadius={6}
                stroke="none"
                startAngle={90}
                endAngle={-270}
                animationDuration={900}
              >
                {data.map((item) => (
                  <Cell key={item.key} className={item.fill} />
                ))}
              </Pie>
              <Tooltip content={renderTooltip} wrapperClassName="outline-none" />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <strong className="text-app text-[24px] leading-tight font-bold">
              {percent(payments.paid)}
            </strong>
            <span className="text-app-muted text-[13px]">
              {t('dashboard.admin.payments.collectedRate')}
            </span>
          </div>
        </div>
        <dl className="flex min-w-0 flex-1 flex-col text-[13px]">
          {data.map((item) => (
            <div
              key={item.key}
              className="border-app-border flex items-center justify-between gap-2 py-2 not-first:border-t"
            >
              <dt className="text-app-muted flex min-w-0 items-center gap-2">
                <span className={`h-2 w-2 shrink-0 rounded-full ${item.dot}`} />
                <span className="truncate">{t(`dashboard.admin.payments.${item.key}`)}</span>
              </dt>
              <dd className="text-app font-semibold whitespace-nowrap">
                {formatMoneyShort(item.value, locale, t)}
              </dd>
            </div>
          ))}
          <div className="bg-surface-muted mt-2 flex items-center justify-between gap-2 rounded-lg px-3 py-2">
            <dt className="text-app-muted truncate">{t('dashboard.admin.payments.total')}</dt>
            <dd className="text-app font-semibold whitespace-nowrap">
              {formatMoneyShort(total, locale, t)}
            </dd>
          </div>
        </dl>
      </div>
    </DashboardCard>
  )
}
