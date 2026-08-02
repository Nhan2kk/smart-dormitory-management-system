import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CreditCard,
  ShieldAlert,
  TriangleAlert,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { DashboardStatId } from '../../../common/types'
import { MOCK_DASHBOARD } from '../../../mocks/dashboard.mock'
import { StatCard } from '../components/StatCard'

const UtilityUsageChart = lazy(() =>
  import('../components/UtilityUsageChart').then((module) => ({
    default: module.UtilityUsageChart,
  })),
)

const STAT_ICONS: Record<DashboardStatId, LucideIcon> = {
  students: Users,
  occupancy: BedDouble,
  revenue: CreditCard,
  incidents: TriangleAlert,
}

const STAT_TRANSLATION_KEYS = {
  students: ['dashboard.totalStudents', 'dashboard.totalStudentsHint'],
  occupancy: ['dashboard.occupancy', 'dashboard.occupancyHint'],
  revenue: ['dashboard.monthlyRevenue', 'dashboard.monthlyRevenueHint'],
  incidents: ['dashboard.unresolved', 'dashboard.unresolvedHint'],
} as const

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const formatStatValue = (id: DashboardStatId, value: number) => {
    if (id === 'students') return new Intl.NumberFormat(i18n.resolvedLanguage).format(value)
    if (id === 'occupancy') return `${value}%`
    if (id === 'revenue') return `${value.toFixed(2)}B`
    return String(value).padStart(2, '0')
  }

  return (
    <section className="app-scrollbar flex h-full min-h-0 flex-col gap-4 overflow-y-auto xl:overflow-hidden">
      <div className="flex shrink-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-app text-[22px] font-extrabold tracking-tight">
            {t('dashboard.title')}
          </h1>
          <p className="text-app-muted mt-1 text-sm">{t('dashboard.greeting')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="surface-card text-app-muted flex items-center gap-2 rounded-lg px-3 py-2 text-sm">
            <CalendarDays size={17} />
            <span>
              {new Intl.DateTimeFormat(i18n.resolvedLanguage, {
                dateStyle: 'medium',
              }).format(new Date(MOCK_DASHBOARD.updatedAt))}
            </span>
          </div>
          <Link
            to={ROUTE_PATHS.students}
            className="bg-primary text-on-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold"
          >
            {t('dashboard.manageStudents')}
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>

      <div className="grid shrink-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {MOCK_DASHBOARD.stats.map((stat) => {
          const [labelKey, descriptionKey] = STAT_TRANSLATION_KEYS[stat.id]
          return (
            <StatCard
              key={stat.id}
              label={t(labelKey)}
              value={formatStatValue(stat.id, stat.value)}
              description={t(descriptionKey)}
              icon={STAT_ICONS[stat.id]}
              tone={stat.tone}
              badge={stat.badge === 'needsAction' ? t('dashboard.needsAction') : stat.badge}
            />
          )
        })}
      </div>

      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
        <article className="surface-card flex min-h-[360px] flex-col rounded-xl p-4 xl:min-h-0">
          <div>
            <h2 className="text-app text-lg font-bold">{t('dashboard.utilities')}</h2>
            <p className="text-app-muted mt-1 text-sm">{t('dashboard.utilitiesHint')}</p>
          </div>
          <div className="mt-2 flex min-h-0 flex-1 flex-col">
            <Suspense
              fallback={
                <div className="bg-surface-muted min-h-[170px] flex-1 animate-pulse rounded-lg" />
              }
            >
              <UtilityUsageChart data={MOCK_DASHBOARD.utilityUsage} />
            </Suspense>
          </div>
        </article>

        <div className="grid min-h-[520px] gap-4 xl:min-h-0 xl:grid-rows-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
          <article className="surface-card flex min-h-0 flex-col rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-app text-base font-bold">{t('dashboard.systemAlerts')}</h2>
                <p className="text-app-muted mt-0.5 text-xs">
                  {String(MOCK_DASHBOARD.alerts.length).padStart(2, '0')}{' '}
                  {t('dashboard.needsAction').toLowerCase()}
                </p>
              </div>
              <div className="soft-danger grid h-9 w-9 place-items-center rounded-lg">
                <ShieldAlert size={18} />
              </div>
            </div>
            <div className="mt-3 grid min-h-0 flex-1 gap-2">
              {MOCK_DASHBOARD.alerts.map((alert) => (
                <Link
                  key={alert.id}
                  to={alert.targetPath}
                  className="bg-surface-muted dashboard-hover flex min-h-0 items-center gap-3 rounded-lg p-2.5"
                >
                  <div
                    className={
                      alert.severity === 'danger'
                        ? 'soft-danger grid h-8 w-8 shrink-0 place-items-center rounded-lg'
                        : 'soft-warning grid h-8 w-8 shrink-0 place-items-center rounded-lg'
                    }
                  >
                    <TriangleAlert size={15} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-app truncate text-sm font-semibold">{t(alert.titleKey)}</p>
                    <p className="text-app-muted text-[11px]">
                      {alert.minutesAgo} {t('dashboard.minutesShort')}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
            <Link
              to={ROUTE_PATHS.aiAlerts}
              className="text-primary border-app-border mt-3 flex shrink-0 items-center justify-center gap-2 border-t pt-2.5 text-xs font-bold"
            >
              {t('dashboard.viewAll')}
              <ArrowRight size={14} />
            </Link>
          </article>

          <article className="surface-card flex min-h-0 flex-col rounded-xl p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-app text-base font-bold">{t('dashboard.schedule')}</h2>
              <CalendarDays className="text-primary" size={18} />
            </div>
            <div className="mt-3 grid min-h-0 flex-1 gap-2 xl:grid-cols-3">
              {MOCK_DASHBOARD.events.map((event) => (
                <div
                  key={event.id}
                  className="bg-surface-muted dashboard-hover flex min-h-0 items-center gap-3 rounded-lg px-3 py-2"
                >
                  <span className="soft-primary grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold">
                    {event.day}
                  </span>
                  <div className="min-w-0">
                    <p className="text-app truncate text-xs font-semibold">{t(event.titleKey)}</p>
                    <p className="text-app-muted mt-0.5 text-[11px]">
                      {event.startTime} - {event.endTime}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
