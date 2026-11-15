import { BedDouble, ClipboardList, TriangleAlert, Users, WalletCards, Wrench } from 'lucide-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { StatCard, StatCardGrid } from '../../../common/components'
import type { AdminDashboardData } from '../../../common/types'
import { formatMoneyShort, percentChange, toIntlLocale } from '../utils/format'

/** Hàng 5 thẻ chỉ số: 4 thẻ trạng thái hiện tại + doanh thu theo kỳ đang lọc. */
export function DashboardKpiRow({
  data,
  loading = false,
}: {
  data: AdminDashboardData
  loading?: boolean
}) {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage)
  const number = (value: number, digits = 0) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)
  const { snapshot } = data
  const occupancy = snapshot.capacity ? (snapshot.residents / snapshot.capacity) * 100 : 0
  const pendingTotal = data.pendingTasks.reduce((sum, task) => sum + task.count, 0)
  const revenueChange = percentChange(data.revenue, data.previousRevenue)

  const cards: ReactElement[] = [
    <StatCard
      key="residents"
      size="sm"
      loading={loading}
      className="is-elevated h-full"
      tone="primary"
      icon={Users}
      label={t('dashboard.admin.kpis.residents')}
      value={number(snapshot.residents)}
      meta={[
        { label: t('dashboard.admin.kpiMeta.capacity'), value: number(snapshot.capacity) },
        { label: t('dashboard.admin.kpiMeta.occupancy'), value: `${number(occupancy, 1)}%` },
      ]}
    />,
    <StatCard
      key="vacantBeds"
      size="sm"
      loading={loading}
      className="is-elevated h-full"
      tone="green"
      icon={BedDouble}
      label={t('dashboard.admin.kpis.vacantBeds')}
      value={number(snapshot.vacantBeds)}
      note={{
        icon: Wrench,
        tone: 'neutral',
        text: t('dashboard.admin.kpiMeta.maintenanceBeds', { count: snapshot.maintenanceBeds }),
      }}
    />,
    <StatCard
      key="revenue"
      size="sm"
      loading={loading}
      className="is-elevated h-full"
      tone="violet"
      icon={WalletCards}
      label={t('dashboard.admin.kpis.revenue')}
      value={formatMoneyShort(data.revenue, locale, t)}
      trend={
        revenueChange === undefined
          ? undefined
          : { value: revenueChange, label: t('dashboard.admin.vsPreviousPeriod') }
      }
    />,
    <StatCard
      key="overdueDebt"
      size="sm"
      loading={loading}
      className="is-elevated h-full"
      tone="red"
      icon={TriangleAlert}
      label={t('dashboard.admin.kpis.overdueDebt')}
      value={formatMoneyShort(snapshot.overdueAmount, locale, t)}
      note={{
        text: t('dashboard.admin.kpiMeta.overdueStudents', { count: snapshot.overdueStudents }),
      }}
    />,
    <StatCard
      key="pendingTasks"
      size="sm"
      loading={loading}
      className="is-elevated h-full"
      tone="orange"
      icon={ClipboardList}
      label={t('dashboard.admin.kpis.pendingTasks')}
      value={number(pendingTotal)}
      note={{ text: t('dashboard.admin.kpiMeta.needsAction') }}
    />,
  ]

  return (
    <StatCardGrid count={cards.length} className="!gap-4">
      {cards}
    </StatCardGrid>
  )
}
