import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BedDouble,
  BellRing,
  CalendarDays,
  ClipboardList,
  Droplets,
  FileClock,
  ReceiptText,
  TriangleAlert,
  Users,
  WalletCards,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAuthStore } from '../../../app/store/auth.store'
import type { AdminDashboardKpi, AdminDashboardKpiId } from '../../../common/types'
import { MOCK_ADMIN_DASHBOARD } from '../../../mocks/dashboard.mock'

const KPI_ICONS: Record<AdminDashboardKpiId, LucideIcon> = {
  residents: Users,
  occupancy: BedDouble,
  pendingRegistrations: ClipboardList,
  expiringRecords: FileClock,
  electricity: Zap,
  water: Droplets,
}

const KPI_TONES: Record<AdminDashboardKpiId, string> = {
  residents: 'bg-surface-muted text-primary',
  occupancy: 'bg-surface-muted text-primary',
  pendingRegistrations: 'bg-surface-muted text-primary',
  expiringRecords: 'soft-warning',
  electricity: 'soft-success',
  water: 'bg-surface-muted text-secondary',
}

const ALERT_TONES = {
  danger: 'soft-danger',
  warning: 'soft-warning',
  primary: 'bg-surface-muted text-primary',
  success: 'soft-success',
  secondary: 'bg-surface-muted text-secondary',
} as const

function DashboardKpiCard({ kpi, locale }: { kpi: AdminDashboardKpi; locale: string }) {
  const { t } = useTranslation()
  const Icon = KPI_ICONS[kpi.id]
  const value = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(kpi.value)

  return (
    <article className="border-app-border bg-surface flex min-h-24 flex-col rounded-xl border p-3">
      <div className="flex items-center gap-2">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${KPI_TONES[kpi.id]}`}
        >
          <Icon size={19} />
        </span>
        <h2 className="text-app-muted text-sm font-semibold">
          {t(`dashboard.admin.kpis.${kpi.id}`)}
        </h2>
      </div>
      <div className="mt-2 flex items-end gap-1.5">
        <strong className="text-app text-[22px] leading-none font-semibold">{value}</strong>
        {kpi.unit && <span className="text-app-muted text-[13px]">{kpi.unit}</span>}
      </div>
      <div className="mt-auto pt-1">
        {kpi.change !== undefined ? (
          <p className="text-success flex items-center gap-1 text-[13px]">
            {kpi.change > 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
            {Math.abs(kpi.change)}%{' '}
            <span className="text-app-muted">{t('dashboard.admin.vsLastMonth')}</span>
          </p>
        ) : (
          <p className="text-primary text-[13px] font-medium">
            {t(`dashboard.admin.notes.${kpi.noteKey}`)}
          </p>
        )}
      </div>
    </article>
  )
}

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const { user } = useAuthStore()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const formatNumber = (value: number) => new Intl.NumberFormat(locale).format(value)
  const formatCurrency = (value: number) =>
    `${formatNumber(value)} ${t('dashboard.admin.currency')}`
  const occupancyTotal =
    MOCK_ADMIN_DASHBOARD.occupancy.occupied + MOCK_ADMIN_DASHBOARD.occupancy.vacant
  const occupancyRate = (MOCK_ADMIN_DASHBOARD.occupancy.occupied / occupancyTotal) * 100
  const occupancyData = [
    { key: 'occupied', value: MOCK_ADMIN_DASHBOARD.occupancy.occupied },
    { key: 'vacant', value: MOCK_ADMIN_DASHBOARD.occupancy.vacant },
  ]
  const paymentData = [
    { key: 'paid', value: MOCK_ADMIN_DASHBOARD.payments.paid },
    { key: 'unpaid', value: MOCK_ADMIN_DASHBOARD.payments.unpaid },
    { key: 'overdue', value: MOCK_ADMIN_DASHBOARD.payments.overdue },
  ]
  const utilityData: Array<{ label: string; electricity: number; water: number }> = []

  return (
    <section className="app-scrollbar flex min-h-full flex-col gap-3 overflow-y-auto text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <div>
          <h1 className="text-app text-[22px] font-semibold">
            {t('dashboard.admin.greeting', { name: user?.fullName ?? t('common.administrator') })}
          </h1>
        </div>
        <div className="border-app-border bg-surface text-app hidden items-center gap-2 rounded-lg border px-3 py-2 font-medium shadow-sm sm:flex">
          <CalendarDays size={17} />
          <span>{t('dashboard.admin.dateRange')}</span>
        </div>
      </header>

      <div className="grid shrink-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {MOCK_ADMIN_DASHBOARD.kpis
          .filter((kpi) => kpi.id !== 'electricity' && kpi.id !== 'water')
          .map((kpi) => (
            <DashboardKpiCard key={kpi.id} kpi={kpi} locale={locale} />
          ))}
      </div>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-12 xl:grid-rows-[1.05fr_0.95fr]">
        <article className="border-app-border bg-surface flex min-h-[280px] flex-col rounded-xl border p-3 xl:col-span-5 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-app text-sm font-semibold">{t('dashboard.admin.buildingUsage')}</h2>
            <div className="text-app-muted flex gap-3 text-[13px]">
              <span className="text-primary">■ {t('dashboard.admin.occupancyRate')}</span>
              <span className="text-secondary">■ {t('dashboard.admin.studentCount')}</span>
            </div>
          </div>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={MOCK_ADMIN_DASHBOARD.buildingUsage}
                margin={{ top: 4, right: 0, left: -25, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 3"
                  className="stroke-app-border"
                />
                <XAxis
                  dataKey="building"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10 }}
                  className="fill-app-muted"
                  tickFormatter={(value) => `${t('dashboard.admin.building')} ${value}`}
                />
                <YAxis
                  yAxisId="occupancy"
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10 }}
                  className="fill-app-muted"
                />
                <YAxis yAxisId="students" hide orientation="right" />
                <Tooltip />
                <Bar
                  yAxisId="occupancy"
                  dataKey="occupancy"
                  className="fill-primary"
                  barSize={17}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="students"
                  dataKey="students"
                  className="fill-secondary"
                  barSize={17}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Link
            to={ROUTE_PATHS.buildings}
            className="text-primary mt-1 flex items-center justify-center gap-1 text-[13px] font-semibold"
          >
            {t('dashboard.admin.viewBuildingDetails')} <ArrowRight size={14} />
          </Link>
        </article>

        <article className="border-app-border bg-surface flex min-h-[280px] flex-col rounded-xl border p-3 xl:col-span-3 xl:min-h-0 xl:overflow-hidden">
          <h2 className="text-app text-sm font-semibold">{t('dashboard.admin.residencyStatus')}</h2>
          <div className="relative mt-1 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={occupancyData}
                  dataKey="value"
                  innerRadius="62%"
                  outerRadius="82%"
                  stroke="none"
                >
                  {occupancyData.map((item, index) => (
                    <Cell
                      key={item.key}
                      className={index === 0 ? 'fill-primary' : 'fill-app-border'}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <strong className="text-primary text-[22px] font-semibold">
                {occupancyRate.toFixed(1)}%
              </strong>
              <span className="text-app-muted text-[13px]">
                {t('dashboard.admin.occupancyRate')}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-surface-muted rounded-lg p-2">
              <p className="text-app-muted text-[13px]">{t('dashboard.admin.vacantRooms')}</p>
              <strong className="text-app text-[13px]">
                {formatNumber(MOCK_ADMIN_DASHBOARD.occupancy.vacant)}
              </strong>
            </div>
            <div className="bg-surface-muted rounded-lg p-2">
              <p className="text-app-muted text-[13px]">{t('dashboard.admin.transferRequests')}</p>
              <strong className="text-app text-[13px]">
                {MOCK_ADMIN_DASHBOARD.occupancy.transferRequests}
              </strong>
            </div>
          </div>
        </article>

        <article className="border-app-border bg-surface flex min-h-[280px] flex-col rounded-xl border p-3 xl:col-span-4 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">{t('dashboard.admin.utilityUsage')}</h2>
            <div className="text-app-muted flex gap-2 text-[13px]">
              <span className="text-primary">● {t('dashboard.electricity')}</span>
              <span className="text-secondary">● {t('dashboard.water')}</span>
            </div>
          </div>
          <div className="mt-2 min-h-0 flex-1">
            {utilityData.length === 0 ? (
              <div className="text-app-muted flex h-full items-center justify-center">
                {t('common.noData')}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={utilityData} margin={{ top: 5, right: 3, left: -23, bottom: 0 }}>
                  <CartesianGrid
                    vertical={false}
                    strokeDasharray="3 3"
                    className="stroke-app-border"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10 }}
                    className="fill-app-muted"
                  />
                  <YAxis
                    yAxisId="electricity"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10 }}
                    className="fill-app-muted"
                  />
                  <YAxis yAxisId="water" hide orientation="right" />
                  <Tooltip />
                  <Line
                    yAxisId="electricity"
                    type="monotone"
                    dataKey="electricity"
                    className="stroke-primary"
                    strokeWidth={2.5}
                    dot={{ r: 2 }}
                  />
                  <Line
                    yAxisId="water"
                    type="monotone"
                    dataKey="water"
                    className="stroke-secondary"
                    strokeWidth={2.5}
                    dot={{ r: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
          <Link
            to={ROUTE_PATHS.iot}
            className="text-primary mt-1 flex items-center justify-center gap-1 text-[13px] font-semibold"
          >
            {t('dashboard.admin.viewUtilityDetails')} <ArrowRight size={14} />
          </Link>
        </article>

        <article className="border-app-border bg-surface flex min-h-[250px] flex-col rounded-xl border p-3 xl:col-span-3 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">
              {t('dashboard.admin.newRegistrations')}
            </h2>
            <Link to={ROUTE_PATHS.records} className="text-primary text-[13px] font-medium">
              {t('dashboard.viewAll')}
            </Link>
          </div>
          <div className="mt-2 min-h-0 flex-1 divide-y divide-app-border">
            {MOCK_ADMIN_DASHBOARD.registrations.map((item) => (
              <div key={item.id} className="flex items-center gap-2 py-2">
                <span className="bg-surface-muted text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold">
                  {item.name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-app truncate font-medium">{item.name}</p>
                  <p className="text-app-muted text-[13px]">
                    {t(`dashboard.admin.faculties.${item.facultyKey}`)}
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={
                      item.status === 'new'
                        ? 'soft-success status-badge text-[13px]'
                        : 'soft-warning status-badge text-[13px]'
                    }
                  >
                    {t(`dashboard.admin.registrationStatus.${item.status}`)}
                  </span>
                  <p className="text-app-muted mt-1 text-[13px]">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="border-app-border bg-surface flex min-h-[250px] flex-col rounded-xl border p-3 xl:col-span-3 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">
              {t('dashboard.admin.expiringRecords')}
            </h2>
            <Link to={ROUTE_PATHS.records} className="text-primary text-[13px] font-medium">
              {t('dashboard.viewAll')}
            </Link>
          </div>
          <div className="mt-2 min-h-0 flex-1 divide-y divide-app-border">
            {MOCK_ADMIN_DASHBOARD.expiringRecords.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <p className="text-app font-medium">
                    {t('dashboard.admin.room')} {item.room} · {item.studentCount}{' '}
                    {t('dashboard.admin.studentsShort')}
                  </p>
                  <p className="text-app-muted text-[13px]">{item.contractCode}</p>
                </div>
                <span className="text-danger shrink-0 text-[13px]">
                  {t('dashboard.admin.daysLeft', { count: item.daysRemaining })}
                </span>
              </div>
            ))}
          </div>
        </article>

        <article className="border-app-border bg-surface flex min-h-[250px] flex-col rounded-xl border p-3 xl:col-span-3 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">{t('dashboard.admin.payment')}</h2>
            <WalletCards className="text-primary" size={18} />
          </div>
          <div className="relative min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentData}
                  dataKey="value"
                  innerRadius="55%"
                  outerRadius="78%"
                  stroke="none"
                >
                  {paymentData.map((item, index) => (
                    <Cell
                      key={item.key}
                      className={
                        index === 0 ? 'fill-success' : index === 1 ? 'fill-warning' : 'fill-danger'
                      }
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <ReceiptText
              className="text-primary pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
              size={22}
            />
          </div>
          <div className="space-y-1.5">
            {paymentData.map((item) => (
              <div key={item.key} className="flex justify-between gap-2 text-[13px]">
                <span className="text-app-muted">
                  {t(`dashboard.admin.paymentStatus.${item.key}`)}
                </span>
                <strong className="text-app">{formatCurrency(item.value)}</strong>
              </div>
            ))}
            <div className="border-app-border flex justify-between border-t pt-2">
              <span className="text-app-muted">{t('dashboard.admin.totalReceivable')}</span>
              <strong className="text-app">
                {formatCurrency(paymentData.reduce((sum, item) => sum + item.value, 0))}
              </strong>
            </div>
          </div>
        </article>

        <article className="border-app-border bg-surface flex min-h-[250px] flex-col rounded-xl border p-3 xl:col-span-3 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">
              {t('dashboard.admin.alertsAndIncidents')}
            </h2>
            <BellRing className="text-danger" size={18} />
          </div>
          <div className="mt-2 min-h-0 flex-1 space-y-1.5">
            {MOCK_ADMIN_DASHBOARD.alerts
              .filter(
                (item) => item.titleKey !== 'abnormalWater' && item.titleKey !== 'iotDisconnected',
              )
              .map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-lg py-1">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${ALERT_TONES[item.tone]}`}
                  >
                    <TriangleAlert size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-app truncate font-medium">
                      {t(`dashboard.admin.alertItems.${item.titleKey}`)}
                    </p>
                    <p className="text-app-muted truncate text-[13px]">
                      {t(`dashboard.admin.alertItems.${item.detailKey}`)}
                    </p>
                  </div>
                  <span className="text-app-muted shrink-0 text-[13px]">
                    {t(`dashboard.admin.alertItems.${item.timeKey}`)}
                  </span>
                </div>
              ))}
          </div>
          <Link
            to={ROUTE_PATHS.aiAlerts}
            className="text-primary border-app-border mt-1 flex items-center justify-center gap-1 border-t pt-2 text-[13px] font-semibold"
          >
            {t('dashboard.admin.viewAllAlerts')} <ArrowRight size={14} />
          </Link>
        </article>
      </div>
    </section>
  )
}
