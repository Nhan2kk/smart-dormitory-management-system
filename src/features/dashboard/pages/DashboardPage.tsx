import { RefreshButton } from '../../../common/components'
import { Megaphone } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { BuildingOccupancyCard } from '../components/BuildingOccupancyCard'
import { DashboardGridSkeleton } from '../components/DashboardGridSkeleton'
import { DashboardKpiRow } from '../components/DashboardKpiRow'
import { DashboardPeriodFilter } from '../components/DashboardPeriodFilter'
import { DashboardTrendCard } from '../components/DashboardTrendCard'
import { OpenIncidentsCard } from '../components/OpenIncidentsCard'
import { PaymentStatusCard } from '../components/PaymentStatusCard'
import { PendingTasksCard } from '../components/PendingTasksCard'
import { StayTermAlerts } from '../components/StayTermAlerts'
import { useAdminDashboard } from '../hooks/useAdminDashboard'
import { toIntlLocale } from '../utils/format'
import { readDashboardRange } from '../utils/period'

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage)
  const [searchParams, setSearchParams] = useSearchParams()
  const range = useMemo(() => readDashboardRange(searchParams), [searchParams])
  const { data, loading, reload } = useAdminDashboard(range)
  // Lần tải đầu: các thẻ hiện khung chờ; các lần lọc sau giữ thẻ thật (thẻ số liệu tự hiện skeleton).
  const ready = useFirstLoad(loading)
  const updatedAt = new Date(data.updatedAt)

  return (
    <section className="system-accent dashboard-page app-scrollbar flex min-h-full flex-col overflow-x-hidden overflow-y-auto px-1.5 text-[13px] xl:h-full xl:min-h-0 xl:overflow-y-hidden">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 !pb-0">
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0">
            <h1 className="text-app text-[24px] leading-tight font-bold tracking-tight">
              {t('dashboard.admin.title')}
            </h1>
            <p className="text-app-muted mt-0.5 truncate text-[13px]">
              {t('dashboard.admin.subtitle')}
            </p>
          </div>
          {data.campaign && (
            <Link
              to={ROUTE_PATHS.registrationCampaigns}
              title={data.campaign.name}
              className="soft-success hidden items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium hover:opacity-80 lg:inline-flex"
            >
              <Megaphone size={14} />
              {t('dashboard.admin.campaignOpen')}
            </Link>
          )}
        </div>
        <div className="flex min-w-0 items-center gap-3">
          <span className="text-app-muted hidden text-[13px] whitespace-nowrap xl:inline">
            {t('dashboard.admin.updatedAt', {
              time: `${new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(updatedAt)}, ${new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(updatedAt)}`,
            })}
          </span>
          <RefreshButton onClick={() => void reload()} loading={loading} />
          <DashboardPeriodFilter
            range={range}
            onPresetChange={(period) => setSearchParams({ period }, { replace: true })}
            onCustomChange={(from, to) =>
              setSearchParams({ period: 'custom', from, to }, { replace: true })
            }
          />
        </div>
      </header>

      <DashboardKpiRow data={data} loading={loading} />
      {ready && <StayTermAlerts alerts={data.termAlerts} />}

      {!ready ? (
        <DashboardGridSkeleton />
      ) : (
        <div className="grid min-h-0 flex-1 !gap-4 mt-1 md:grid-cols-2 xl:grid-cols-12 xl:grid-rows-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <DashboardTrendCard
            range={range}
            points={data.trend}
            utilityAvailable={data.utilityAvailable}
            className="md:col-span-2 xl:col-span-8"
          />
          <BuildingOccupancyCard buildings={data.buildings} className="xl:col-span-4" />
          <PendingTasksCard tasks={data.pendingTasks} className="xl:col-span-4" />
          <PaymentStatusCard payments={data.payments} className="xl:col-span-4" />
          <OpenIncidentsCard
            incidents={data.incidents}
            total={data.openIncidentCount}
            className="xl:col-span-4"
          />
        </div>
      )}
    </section>
  )
}
