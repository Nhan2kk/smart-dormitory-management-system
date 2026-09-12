import {
  BedDouble,
  Bell,
  Building2,
  ClipboardList,
  Droplets,
  FileText,
  Headphones,
  Info,
  ReceiptText,
  Sun,
  UserRound,
  WalletCards,
  Wrench,
  Zap,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { hasPermission } from '../../../common/utils/permission'
import {
  MOCK_STUDENT_DASHBOARD_PAYMENTS,
  MOCK_STUDENT_DASHBOARD_PROFILE,
  MOCK_STUDENT_DASHBOARD_RESIDENCE,
  MOCK_STUDENT_DASHBOARD_SUMMARY,
  MOCK_STUDENT_DASHBOARD_USAGE,
} from '../../../mocks/student-dashboard.mock'

export function StudentDashboardPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const profile = MOCK_STUDENT_DASHBOARD_PROFILE
  const residence = MOCK_STUDENT_DASHBOARD_RESIDENCE
  const summary = MOCK_STUDENT_DASHBOARD_SUMMARY
  const currentDebt = MOCK_STUDENT_DASHBOARD_PAYMENTS.reduce(
    (total, payment) => total + payment.amount,
    0,
  )
  const locale = i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN'
  const formatCurrency = (amount: number) =>
    `${new Intl.NumberFormat(locale).format(amount)} ${t('studentDashboard.currency')}`
  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(locale).format(new Date(`${date}T00:00:00`))
  const chartData = MOCK_STUDENT_DASHBOARD_USAGE.map((item) => ({
    ...item,
    label: t(`studentDashboard.days.${item.day}`),
  }))
  const quickActions = [
    {
      key: 'registerDorm',
      icon: ClipboardList,
      permission: PERMISSIONS.REGISTRATION_READ,
      action: () => navigate(ROUTE_PATHS.studentRegisterDorm),
    },
    {
      key: 'checkIn',
      icon: BedDouble,
      permission: PERMISSIONS.CHECK_IN_READ,
      action: () => navigate(ROUTE_PATHS.studentCheckIn),
    },
    {
      key: 'debts',
      icon: WalletCards,
      permission: PERMISSIONS.BILL_READ,
      action: () => navigate(ROUTE_PATHS.studentDebts),
    },
    {
      key: 'residenceRecord',
      icon: FileText,
      permission: PERMISSIONS.RESIDENCY_READ,
      action: () => navigate(ROUTE_PATHS.studentResidencyRecord),
    },
    {
      key: 'support',
      icon: Wrench,
      permission: PERMISSIONS.MAINTENANCE_READ,
      action: () => notify(t('studentDashboard.supportComingSoon')),
    },
  ].filter((item) => hasPermission(user, item.permission))

  return (
    <div className="flex min-h-full flex-col gap-3 text-[13px] xl:h-full xl:min-h-0 xl:overflow-hidden">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <div>
          <h1 className="text-app text-[22px] font-semibold">
            {t('studentDashboard.greeting', {
              name: user?.fullName ?? t('studentDashboard.studentFallback'),
            })}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => notify(t('studentDashboard.supportComingSoon'))}
          className="border-app-border bg-surface text-app hidden items-center gap-2 rounded-lg border px-4 py-2 font-semibold shadow-sm sm:inline-flex"
        >
          <Headphones size={17} />
          {t('studentDashboard.quickSupport')}
        </button>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-12 xl:grid-rows-[minmax(0,1.08fr)_146px_minmax(0,0.95fr)]">
        <section className="border-app-border bg-surface flex flex-col rounded-xl border p-4 xl:col-span-4 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">{t('studentDashboard.studentInfo')}</h2>
            <span className="soft-success status-badge text-[13px]">
              {t('studentDashboard.active')}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <span className="bg-surface-muted text-primary flex h-12 w-12 shrink-0 items-center justify-center rounded-full">
              <UserRound size={25} />
            </span>
            <div>
              <p className="text-app text-sm font-semibold">{user?.fullName}</p>
              <p className="text-app-muted mt-0.5">
                {t('studentDashboard.studentCode')}: {profile.studentCode}
              </p>
            </div>
          </div>
          <dl className="mt-2 flex min-h-0 flex-1 flex-col divide-y divide-app-border">
            {[
              ['faculty', t(`studentDashboard.values.${profile.faculty}`)],
              ['major', t(`studentDashboard.values.${profile.major}`)],
              ['academicYear', profile.academicYear],
              ['email', profile.email],
              ['phone', profile.phone],
            ].map(([key, value]) => (
              <div key={key} className="flex flex-1 items-center justify-between gap-3 py-1">
                <dt className="text-app-muted">{t(`studentDashboard.${key}`)}</dt>
                <dd className="text-app truncate font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-app-border bg-surface flex flex-col rounded-xl border p-4 xl:col-span-5 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">
              {t('studentDashboard.residenceInfo')}
            </h2>
            <Building2 className="text-primary" size={19} />
          </div>
          <div className="mt-3 grid min-h-0 flex-1 grid-cols-[96px_1fr] gap-4">
            <div className="bg-surface-muted flex flex-col items-center justify-center rounded-xl p-3 text-center">
              <strong className="text-primary text-[22px]">{residence.room}</strong>
              <span className="text-app-muted mt-1 rounded-md px-2 py-0.5">
                {t('studentDashboard.building')} {residence.building}
              </span>
              <span className="border-app-border bg-surface text-primary mt-2 flex h-10 w-10 items-center justify-center rounded-full border">
                <Building2 size={22} />
              </span>
            </div>
            <dl className="flex min-h-0 flex-col divide-y divide-app-border">
              {[
                ['room', residence.room],
                ['bed', residence.bed],
                ['roomType', t(`studentDashboard.values.${residence.roomType}`)],
                ['checkInDate', formatDate(residence.checkInDate)],
                [
                  'expiryDate',
                  t('studentDashboard.expiryWithDays', {
                    date: formatDate(residence.expiryDate),
                    count: residence.remainingDays,
                  }),
                ],
              ].map(([key, value]) => (
                <div key={key} className="flex flex-1 items-center justify-between gap-3 py-1.5">
                  <dt className="text-app-muted">{t(`studentDashboard.${key}`)}</dt>
                  <dd className="text-app font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <button
            type="button"
            onClick={() => notify(t('studentDashboard.recordComingSoon'))}
            className="bg-primary text-on-primary mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold"
          >
            <FileText size={16} /> {t('studentDashboard.viewResidenceRecord')}
          </button>
        </section>

        <div className="grid h-full min-h-0 grid-rows-2 gap-3 overflow-hidden xl:col-span-3">
          <section className="bg-primary text-on-primary relative flex min-h-0 flex-col justify-center overflow-hidden rounded-xl p-3 shadow-sm">
            <span className="bg-on-primary/10 absolute -right-6 -top-8 h-24 w-24 rounded-full" />
            <Sun className="text-warning absolute right-5 top-1/2 -translate-y-1/2" size={42} />
            <p className="text-on-primary/75">{t('studentDashboard.currentWeather')}</p>
            <strong className="mt-1 text-[22px]">{summary.temperature}°C</strong>
            <p className="text-on-primary/75 mt-1">
              {t(`studentDashboard.weather.${summary.weatherKey}`)}
            </p>
          </section>
          <section className="border-app-border bg-surface flex min-h-0 flex-col justify-center overflow-hidden rounded-xl border p-3">
            <div className="flex items-center justify-between gap-3">
              <Bell className="text-app-muted" size={18} />
              <span className="text-app-muted text-[13px] font-semibold uppercase tracking-wide">
                {t('studentDashboard.notificationsTitle')}
              </span>
            </div>
            <h2 className="text-app mt-2 text-sm font-semibold">
              {t('studentDashboard.newNotificationTitle')}
            </h2>
            <div className="mt-1 flex items-baseline gap-1">
              <strong className="text-primary text-4xl">{summary.unreadNotifications}</strong>
              <span className="text-primary text-[13px] italic">
                {t('studentDashboard.unreadNotifications')}
              </span>
            </div>
          </section>
        </div>

        <section className="border-app-border bg-surface rounded-xl border p-3 xl:col-span-8 xl:min-h-0 xl:overflow-hidden">
          <h2 className="text-app text-sm font-semibold">{t('studentDashboard.quickActions')}</h2>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {quickActions.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={item.action}
                className="border-app-border text-app hover:bg-surface-muted flex h-16 flex-col items-center justify-center gap-1.5 rounded-lg border p-2 font-medium"
              >
                <item.icon className="text-primary" size={21} />
                {t(`studentDashboard.actions.${item.key}`)}
              </button>
            ))}
          </div>
        </section>

        <section className="border-app-border bg-surface flex flex-col rounded-xl border p-3 xl:col-span-4 xl:min-h-0 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">{t('studentDashboard.currentUsage')}</h2>
            <Info className="text-app-muted" size={18} />
          </div>
          <div className="mt-2 grid min-h-0 flex-1 grid-cols-2 divide-x divide-app-border">
            <div className="flex flex-col items-center justify-center text-center">
              <Zap className="text-warning" size={29} />
              <strong className="text-app mt-1 text-[30px] leading-none font-semibold">
                {summary.electricity}
              </strong>
              <span className="text-app-muted mt-1.5 text-sm">kWh</span>
            </div>
            <div className="flex flex-col items-center justify-center text-center">
              <Droplets className="text-secondary" size={29} />
              <strong className="text-app mt-1 text-[30px] leading-none font-semibold">
                {new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(summary.water)}
              </strong>
              <span className="text-app-muted mt-1.5 text-sm">m³</span>
            </div>
          </div>
        </section>

        <section className="border-app-border bg-surface flex min-h-0 flex-col rounded-xl border p-4 xl:col-span-8 xl:overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-app text-sm font-semibold">{t('studentDashboard.usageChart')}</h2>
              <p className="text-app-muted mt-0.5 text-[13px]">
                {t('studentDashboard.usageChartHint')}
              </p>
            </div>
            <div className="flex gap-3 text-[13px]">
              <span className="text-primary flex items-center gap-1">
                <Zap size={14} />
                {t('studentDashboard.electricity')}
              </span>
              <span className="text-success flex items-center gap-1">
                <Droplets size={14} />
                {t('studentDashboard.water')}
              </span>
            </div>
          </div>
          <div className="mt-2 min-h-0 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -22 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  className="stroke-app-border"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                  className="fill-app-muted"
                />
                <YAxis
                  yAxisId="electricity"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11 }}
                  className="fill-app-muted"
                />
                <YAxis yAxisId="water" hide orientation="right" />
                <Tooltip />
                <Bar
                  yAxisId="electricity"
                  dataKey="electricity"
                  className="fill-primary"
                  barSize={16}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  yAxisId="water"
                  dataKey="water"
                  className="fill-success"
                  barSize={16}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="border-app-border bg-surface flex min-h-0 flex-col rounded-xl border p-4 xl:col-span-4 xl:overflow-hidden">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">{t('studentDashboard.payment')}</h2>
            <ReceiptText className="text-primary" size={18} />
          </div>
          <dl className="mt-3 flex-1 space-y-3">
            {MOCK_STUDENT_DASHBOARD_PAYMENTS.map((payment) => (
              <div key={payment.labelKey} className="flex items-center justify-between gap-3">
                <dt className="text-app-muted">
                  {t(`studentDashboard.payments.${payment.labelKey}`)}
                </dt>
                <dd className="text-app font-medium">{formatCurrency(payment.amount)}</dd>
              </div>
            ))}
          </dl>
          <div className="border-app-border mt-3 flex items-center justify-between border-t pt-3">
            <strong className="text-app">{t('studentDashboard.currentDebt')}</strong>
            <strong className="text-danger text-sm">{formatCurrency(currentDebt)}</strong>
          </div>
          <button
            type="button"
            onClick={() => navigate(ROUTE_PATHS.studentDebts)}
            className="bg-surface-muted text-primary mt-3 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold"
          >
            {t('studentDashboard.paymentHistory')} <ReceiptText size={15} />
          </button>
        </section>
      </div>
    </div>
  )
}
