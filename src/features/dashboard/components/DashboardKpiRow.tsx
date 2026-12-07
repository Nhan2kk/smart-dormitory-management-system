import { BedDouble, ClipboardList, TriangleAlert, Users, WalletCards } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { StatCardGrid } from '../../../common/components'
import type { AdminDashboardData } from '../../../common/types'
import { formatMoneyShort, percentChange, toIntlLocale } from '../utils/format'
import { DashboardKpiCard } from './DashboardKpiCard'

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

  return (
    <StatCardGrid count={5} className="!gap-4">
      <DashboardKpiCard
        loading={loading}
        tone="primary"
        icon={Users}
        label={t('dashboard.admin.kpis.residents')}
        value={number(snapshot.residents)}
        note={{
          text: `${t('dashboard.admin.kpiMeta.occupancy')} ${number(occupancy, 1)}% · ${t('dashboard.admin.kpiMeta.capacity')} ${number(snapshot.capacity)}`,
        }}
      />
      <DashboardKpiCard
        loading={loading}
        tone="blue"
        icon={BedDouble}
        label={t('dashboard.admin.kpis.vacantBeds')}
        value={number(snapshot.vacantBeds)}
        note={{
          text: t('dashboard.admin.kpiMeta.maintenanceBeds', { count: snapshot.maintenanceBeds }),
        }}
      />
      <DashboardKpiCard
        loading={loading}
        tone="primary"
        icon={WalletCards}
        label={t('dashboard.admin.kpis.revenue')}
        value={formatMoneyShort(data.revenue, locale, t)}
        trend={
          revenueChange === undefined
            ? undefined
            : { value: revenueChange, label: t('dashboard.admin.vsPreviousPeriod') }
        }
      />
      <DashboardKpiCard
        loading={loading}
        tone="red"
        icon={TriangleAlert}
        label={t('dashboard.admin.kpis.overdueDebt')}
        value={formatMoneyShort(snapshot.overdueAmount, locale, t)}
        note={{
          text: t('dashboard.admin.kpiMeta.overdueStudents', { count: snapshot.overdueStudents }),
        }}
      />
      <DashboardKpiCard
        loading={loading}
        tone="orange"
        icon={ClipboardList}
        label={t('dashboard.admin.kpis.pendingTasks')}
        value={number(pendingTotal)}
        note={
          pendingTotal > 0
            ? { text: t('dashboard.admin.kpiMeta.needsAction'), highlight: true }
            : { text: t('dashboard.admin.pendingTasks.empty') }
        }
      />
    </StatCardGrid>
  )
}
