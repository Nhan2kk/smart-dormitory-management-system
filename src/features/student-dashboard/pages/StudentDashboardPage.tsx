import './student-dashboard.css'
import {
  BedDouble,
  Bell,
  Building2,
  ClipboardList,
  Droplets,
  FileText,
  ReceiptText,
  RefreshCw,
  UserRound,
  WalletCards,
  Wrench,
  Zap,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAuthStore } from '../../../app/store/auth.store'
import { useNotificationStore } from '../../../app/store/notification.store'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { hasPermission } from '../../../common/utils/permission'
import { daysUntil, formatDate, formatDateTime } from '../../../common/utils/date'
import { AnimatedNumber, Skeleton } from '../../../common/components/Motion'
import { DashboardSkeleton, DashboardChartSkeleton } from '../components/DashboardSkeleton'
import { useStudentDashboard } from '../hooks/useStudentDashboard'

type ResourceState = {
  pending: boolean
  error: boolean
  allowed: boolean
  reload: () => void
}

/** Mỗi khối giữ bố cục khi tải và phân biệt lỗi, thiếu quyền với dữ liệu rỗng thật. */
function DashboardState({
  resource,
  children,
  skeleton,
  className = '',
}: {
  resource: ResourceState
  children: ReactNode
  skeleton: ReactNode
  className?: string
}) {
  const { t } = useTranslation()
  // Vỏ luôn tồn tại với cùng kích thước cho cả tải, lỗi, rỗng và có dữ liệu.
  const content = !resource.allowed ? (
    <p className="text-app-muted py-4">{t('studentDashboard.unavailable')}</p>
  ) : resource.pending ? (
    <div role="status" aria-label={t('common.loading')} className="contents">
      {skeleton}
    </div>
  ) : resource.error ? (
    <div role="status" className="text-app-muted space-y-2 py-4">
      <p>{t('studentDashboard.loadFailed')}</p>
      <button
        type="button"
        onClick={resource.reload}
        className="text-primary inline-flex items-center gap-1 rounded px-2 py-1"
      >
        <RefreshCw size={14} /> {t('studentDashboard.retry')}
      </button>
    </div>
  ) : (
    children
  )
  return (
    <div data-dashboard-slot aria-busy={resource.pending} className={className}>
      {content}
    </div>
  )
}

export function StudentDashboardPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const {
    profile,
    residence: residenceResource,
    debts,
    payments,
    usage,
    now,
  } = useStudentDashboard()
  const notifications = useNotificationStore()
  const residence = residenceResource.data
  const remainingDays = daysUntil(residence?.expectedEndDate, now)
  const expiryText =
    remainingDays === null
      ? formatDate(residence?.expectedEndDate)
      : t(
          remainingDays >= 0
            ? 'studentDashboard.expiryWithDays'
            : 'studentDashboard.expiredWithDays',
          { date: formatDate(residence?.expectedEndDate), count: Math.abs(remainingDays) },
        )
  const locale = i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN'
  const money = (amount: number) =>
    `${new Intl.NumberFormat(locale).format(amount)} ${t('studentDashboard.currency')}`
  const number = (value: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(value)
  const text = (value?: string | null) => value?.trim() || '—'
  const chartData = usage.data?.chart ?? []
  // Mỗi ngày giữ chỗ hai cột (điện trái, nước phải), kể cả cột 0 hoặc trống. Chỉ một loại có cột nhìn
  // thấy được thì ẩn loại kia để cột còn lại nằm giữa nhãn ngày.
  const hasElectricity = chartData.some((row) => (row.electricity ?? 0) > 0)
  const hasWater = chartData.some((row) => (row.water ?? 0) > 0)
  const hideElectricity = hasWater && !hasElectricity
  const hideWater = hasElectricity && !hasWater
  // Lần tải đầu: cả trang dạng wireframe (tiêu đề thẻ, nút, liên kết cũng thành khối xám).
  const anyPending =
    [profile, residenceResource, debts, payments, usage].some((r) => r.pending) ||
    notifications.loading
  const [ready, setReady] = useState(false)
  if (!ready && !anyPending) setReady(true)
  const notificationState: ResourceState = {
    pending: notifications.loading,
    error: Boolean(notifications.error),
    allowed: hasPermission(user, PERMISSIONS.NOTIFICATION_READ),
    reload: () => void notifications.reload(),
  }
  const quickActions = [
    {
      key: 'registerDorm',
      icon: ClipboardList,
      permission: PERMISSIONS.REGISTRATION_READ,
      path: ROUTE_PATHS.studentRegisterDorm,
    },
    {
      key: 'checkIn',
      icon: BedDouble,
      permission: PERMISSIONS.CHECK_IN_READ,
      path: ROUTE_PATHS.studentCheckIn,
    },
    {
      key: 'debts',
      icon: WalletCards,
      permission: PERMISSIONS.BILL_READ,
      path: ROUTE_PATHS.studentDebts,
    },
    {
      key: 'residenceRecord',
      icon: FileText,
      permission: PERMISSIONS.RESIDENCY_READ,
      path: ROUTE_PATHS.studentResidencyRecord,
    },
    {
      key: 'support',
      icon: Wrench,
      permission: PERMISSIONS.MAINTENANCE_READ,
      path: ROUTE_PATHS.studentRequests,
    },
  ].filter((item) => hasPermission(user, item.permission))

  return (
    <div className="student-dashboard flex min-h-full flex-col gap-3 text-[13px]">
      <header className="flex min-h-14 shrink-0 items-center justify-between gap-4">
        <h1 className="text-app text-[22px] font-semibold">
          {t('studentDashboard.greeting', {
            name: profile.data?.fullName || user?.fullName || t('studentDashboard.studentFallback'),
          })}
        </h1>
      </header>
      <div
        aria-busy={!ready}
        className={`student-dashboard-grid motion-stagger ${ready ? '' : 'motion-wireframe'} grid gap-3 xl:grid-cols-12 xl:grid-rows-[minmax(340px,auto)_minmax(180px,auto)_minmax(360px,auto)]`}
      >
        <section className="student-dashboard-card border-app-border bg-surface min-h-[324px] min-w-0 rounded-xl border p-4 xl:col-span-4">
          <div className="flex min-h-6 items-center justify-between gap-2">
            <h2 className="text-app text-sm font-semibold">{t('studentDashboard.studentInfo')}</h2>
            {profile.pending ? (
              <Skeleton className="h-6 w-24 rounded-full" />
            ) : (
              profile.data && (
                <span
                  className={`status-badge ${profile.data.status === 'active' ? 'soft-success' : 'soft-secondary'}`}
                >
                  {t(
                    profile.data.status === 'active'
                      ? 'studentDashboard.active'
                      : 'studentDashboard.inactive',
                  )}
                </span>
              )
            )}
          </div>
          <DashboardState
            resource={profile}
            className="min-h-[272px]"
            skeleton={<DashboardSkeleton variant="profile" />}
          >
            {profile.data && (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <span className="bg-surface-muted text-primary grid h-12 w-12 shrink-0 place-items-center rounded-full">
                    <UserRound size={25} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-app font-semibold">{profile.data.fullName}</p>
                    <p className="text-app-muted mt-0.5">
                      {t('studentDashboard.studentCode')}: {text(profile.data.studentCode)}
                    </p>
                  </div>
                </div>
                <dl className="divide-app-border mt-3 divide-y">
                  {[
                    ['faculty', profile.data.education.faculty],
                    ['major', profile.data.education.major || profile.data.education.fieldOfStudy],
                    [
                      'academicYear',
                      profile.data.education.cohort || profile.data.education.academicPeriod,
                    ],
                    ['email', profile.data.personal.email],
                    ['phone', profile.data.personal.phone],
                  ].map(([key, value]) => (
                    <div key={key} className="flex items-start justify-between gap-3 py-2">
                      <dt className="text-app-muted shrink-0">{t(`studentDashboard.${key}`)}</dt>
                      <dd className="text-app min-w-0 text-right font-medium break-words">
                        {text(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </DashboardState>
        </section>

        <section className="student-dashboard-card border-app-border bg-surface flex min-h-[328px] min-w-0 flex-col rounded-xl border p-4 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-app text-sm font-semibold">
              {t('studentDashboard.residenceInfo')}
            </h2>
            <Building2 className="text-primary" size={19} />
          </div>
          <DashboardState
            resource={residenceResource}
            className="flex min-h-[228px] flex-1 flex-col"
            skeleton={<DashboardSkeleton variant="residence" />}
          >
            {residence ? (
              <div className="mt-3 grid flex-1 grid-cols-[96px_1fr] gap-4">
                <div className="bg-surface-muted flex flex-col items-center justify-center rounded-xl p-3 text-center">
                  <strong className="text-primary text-[22px]">{text(residence.roomCode)}</strong>
                  <span className="text-app-muted mt-1">{text(residence.buildingName)}</span>
                  <Building2 size={22} className="text-primary mt-3" />
                </div>
                <dl className="divide-app-border divide-y">
                  {[
                    ['room', text(residence.roomCode)],
                    ['bed', text(residence.bedCode)],
                    ['floor', text(residence.floorName)],
                    ['effectiveDate', formatDate(residence.effectiveDate)],
                    ['expiryDate', expiryText],
                  ].map(([key, value]) => (
                    <div key={key} className="flex items-start justify-between gap-3 py-2">
                      <dt className="text-app-muted">{t(`studentDashboard.${key}`)}</dt>
                      <dd
                        className={`text-right font-medium ${key === 'expiryDate' && remainingDays !== null && remainingDays < 0 ? 'text-danger' : 'text-app'}`}
                      >
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : (
              <p className="text-app-muted py-5">{t('studentDashboard.noResidence')}</p>
            )}
          </DashboardState>
          {residenceResource.allowed &&
            (residenceResource.pending ? (
              <div className="mt-3 h-10 shrink-0" aria-hidden="true">
                <Skeleton className="h-10 w-full rounded-lg" />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate(ROUTE_PATHS.studentResidencyRecord)}
                className="bg-primary text-on-primary mt-3 flex h-10 shrink-0 w-full items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold"
              >
                <FileText size={16} />
                {t('studentDashboard.viewResidenceRecord')}
              </button>
            ))}
        </section>

        <div className="student-dashboard-summary grid gap-3 xl:col-span-3">
          <section className="student-dashboard-card border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app flex items-center gap-2 font-semibold">
              <WalletCards size={18} />
              {t('studentDashboard.pendingPayments')}
            </h2>
            <DashboardState
              resource={debts}
              className="min-h-[72px]"
              skeleton={<DashboardSkeleton variant="count" />}
            >
              <strong className="text-primary mt-2 block text-4xl">
                <AnimatedNumber value={debts.data?.outstandingCount ?? 0} format={number} />
              </strong>
              <p className="text-app-muted mt-1">
                {t('studentDashboard.overdueCount', { count: debts.data?.overdueCount ?? 0 })}
              </p>
            </DashboardState>
          </section>
          <section className="student-dashboard-card border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app flex items-center gap-2 font-semibold">
              <Bell size={18} />
              {t('studentDashboard.notificationsTitle')}
            </h2>
            <DashboardState
              resource={notificationState}
              className="min-h-[92px]"
              skeleton={<DashboardSkeleton variant="notifications" />}
            >
              <div className="mt-2 flex items-baseline gap-2">
                <strong className="text-primary text-4xl">
                  <AnimatedNumber value={notifications.unreadCount} format={number} />
                </strong>
                <span className="text-app-muted">{t('studentDashboard.unreadNotifications')}</span>
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTE_PATHS.studentNotifications)}
                className="text-primary mt-2 font-medium"
              >
                {t('studentDashboard.viewNotifications')}
              </button>
            </DashboardState>
          </section>
        </div>

        <section className="student-dashboard-card border-app-border bg-surface min-h-[180px] rounded-xl border p-4 xl:col-span-8">
          <h2 className="text-app text-sm font-semibold">{t('studentDashboard.quickActions')}</h2>
          <div className="student-dashboard-actions mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {quickActions.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => navigate(item.path)}
                className="border-app-border text-app hover:bg-surface-muted flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-lg border p-2 font-medium transition-colors"
              >
                <item.icon className="text-primary" size={21} />
                {t(`studentDashboard.actions.${item.key}`)}
              </button>
            ))}
          </div>
        </section>

        <section className="student-dashboard-card border-app-border bg-surface min-h-[180px] rounded-xl border p-4 xl:col-span-4">
          <h2 className="text-app text-sm font-semibold">{t('studentDashboard.currentUsage')}</h2>
          <div className="text-app-muted mt-1 min-h-8 text-xs">
            {usage.pending ? (
              <div aria-hidden="true" className="space-y-1">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            ) : (
              <p>{t('studentDashboard.usageScope', { room: usage.data?.roomCode ?? '—' })}</p>
            )}
          </div>
          <DashboardState
            resource={usage}
            className="min-h-[84px]"
            skeleton={<DashboardSkeleton variant="usage" />}
          >
            <dl className="mt-3 space-y-3">
              {(['electricity', 'water'] as const).map((metric) => (
                <div key={metric} className="flex justify-between gap-3">
                  <dt className="text-app-muted">{t(`studentDashboard.${metric}`)}</dt>
                  <dd className="text-app font-semibold">
                    {usage.data?.totals[metric] == null ? (
                      '—'
                    ) : (
                      <AnimatedNumber
                        value={usage.data.totals[metric]}
                        format={number}
                        fractionDigits={3}
                      />
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </DashboardState>
        </section>

        <section className="student-dashboard-card border-app-border bg-surface min-h-[360px] min-w-0 rounded-xl border p-4 xl:col-span-8">
          <h2 className="text-app text-sm font-semibold">{t('studentDashboard.usageChart')}</h2>
          <p className="text-app-muted mt-1">{t('studentDashboard.usageChartHint')}</p>
          {usage.data?.visibleFrom && !usage.data.notCheckedIn && (
            <p className="text-app-muted mt-1 text-xs">
              {t('studentDashboard.usageSince', { time: formatDateTime(usage.data.visibleFrom) })}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-4">
            <span className="text-primary flex items-center gap-1">
              <Zap size={14} />
              {t('studentDashboard.electricity')}
            </span>
            <span className="text-success flex items-center gap-1">
              <Droplets size={14} />
              {t('studentDashboard.water')}
            </span>
          </div>

          <DashboardState
            resource={usage}
            className="student-dashboard-chart-slot mt-3 h-60 min-w-0"
            skeleton={<DashboardChartSkeleton />}
          >
            {usage.data?.notCheckedIn ? (
              <p className="student-dashboard-chart-empty text-app-muted grid min-h-60 place-items-center text-center">
                {t('studentDashboard.usageNotCheckedIn')}
              </p>
            ) : !usage.data?.hasChartData ? (
              <p className="student-dashboard-chart-empty text-app-muted grid min-h-60 place-items-center">
                {t('common.noData')}
              </p>
            ) : (
              <>
                <div className="student-dashboard-chart-canvas h-60 min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        className="stroke-app-border"
                      />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(value: string) =>
                          formatDate(`${value}T12:00:00+07:00`).slice(0, 5)
                        }
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        yAxisId="electricity"
                        tick={{ fontSize: 11 }}
                        width={42}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        yAxisId="water"
                        orientation="right"
                        tick={{ fontSize: 11 }}
                        width={42}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip labelFormatter={(value) => formatDate(`${value}T12:00:00+07:00`)} />
                      <Bar
                        yAxisId="electricity"
                        name={t('studentDashboard.electricity')}
                        dataKey="electricity"
                        className="fill-primary"
                        hide={hideElectricity}
                        barSize={20}
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                      <Bar
                        yAxisId="water"
                        name={t('studentDashboard.water')}
                        dataKey="water"
                        className="fill-success"
                        hide={hideWater}
                        barSize={20}
                        radius={[4, 4, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </>
            )}
          </DashboardState>
        </section>

        <section className="student-dashboard-card border-app-border bg-surface flex min-h-[360px] min-w-0 flex-col rounded-xl border p-4 xl:col-span-4">
          <h2 className="text-app flex items-center justify-between text-sm font-semibold">
            {t('studentDashboard.payment')}
            <ReceiptText className="text-primary" size={18} />
          </h2>
          <p className="text-app-muted mt-1 text-xs">{t('studentDashboard.debtScope')}</p>
          <DashboardState
            resource={payments}
            className="h-40 overflow-y-auto"
            skeleton={<DashboardSkeleton variant="payments" />}
          >
            <dl className="mt-3 space-y-3">
              {payments.data?.content.length ? (
                payments.data.content.map((payment) => (
                  <div
                    key={`${payment.sourceType}-${payment.id}`}
                    className="flex items-start justify-between gap-3"
                  >
                    <dt className="text-app-muted min-w-0 break-words">{payment.title}</dt>
                    <dd className="text-app shrink-0 font-medium">{money(payment.amount)}</dd>
                  </div>
                ))
              ) : (
                <p className="text-app-muted">{t('studentDashboard.noOutstanding')}</p>
              )}
            </dl>
            {payments.data && payments.data.totalElements > 3 && (
              <p className="text-app-muted mt-2 text-xs">
                {t('studentDashboard.morePayments', { count: payments.data.totalElements - 3 })}
              </p>
            )}
          </DashboardState>
          <DashboardState
            resource={debts}
            className="student-dashboard-total-slot min-h-12"
            skeleton={<DashboardSkeleton variant="total" />}
          >
            <div className="border-app-border mt-3 flex items-center justify-between gap-2 border-t pt-3">
              <strong className="text-app">{t('studentDashboard.currentDebt')}</strong>
              <strong className="text-danger">{money(debts.data?.outstandingAmount ?? 0)}</strong>
            </div>
          </DashboardState>
          {debts.allowed &&
            (debts.pending || payments.pending ? (
              <div className="mt-3 h-10 shrink-0" aria-hidden="true">
                <Skeleton className="h-10 w-full rounded-lg" />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate(ROUTE_PATHS.studentDebts)}
                className="bg-surface-muted text-primary mt-3 flex h-10 shrink-0 w-full items-center justify-center gap-2 rounded-lg px-4 py-2 font-semibold"
              >
                {t('studentDashboard.paymentHistory')}
                <ReceiptText size={15} />
              </button>
            ))}
        </section>
      </div>
    </div>
  )
}
