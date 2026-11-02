import { ChartNoAxesColumn, Droplet, RefreshCw, Zap } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { Skeleton } from '../../../common/components/Motion'
import { dashboardDate, type dashboardUsage } from '../utils/dashboard-usage'
import type { StudentHomeState } from '../utils/home-state'
import { SectionTitle } from './HomeKeyDates'

type Usage = ReturnType<typeof dashboardUsage>

type Props = {
  state: StudentHomeState
  usage: {
    data: Usage | null
    pending: boolean
    error: boolean
    allowed: boolean
    reload: () => void
  }
  now: Date
}

/** Tổng điện, nước của phòng trong tháng hiện tại; chưa có phòng thì hiện "—" kèm lời giải thích. */
export function HomeUtilities({ state, usage, now }: Props) {
  const { t, i18n } = useTranslation()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN'
  const number = (value: number | null | undefined) =>
    value == null ? '—' : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)
  // Tháng hiện tại theo giờ Việt Nam, dạng MM/yyyy.
  const [year, monthNumber] = dashboardDate(now).split('-')
  const month = `${monthNumber}/${year}`
  const hasRoom = state === 'resident' && usage.data !== null
  const note = !usage.allowed
    ? null
    : !hasRoom
      ? 'noRoom'
      : usage.data?.notCheckedIn
        ? 'notCheckedIn'
        : null
  const rows = [
    {
      key: 'electricity',
      tone: 'is-electricity',
      icon: <Zap size={18} fill="currentColor" />,
      value: hasRoom ? number(usage.data?.totals.electricity) : '—',
      unit: 'kWh',
    },
    {
      key: 'water',
      tone: 'is-water',
      icon: <Droplet size={18} fill="currentColor" />,
      value: hasRoom ? number(usage.data?.totals.water) : '—',
      unit: 'm³',
    },
  ]

  return (
    <section className="student-home-card flex flex-col p-5">
      <SectionTitle
        icon={<ChartNoAxesColumn size={20} strokeWidth={2.4} />}
        title={t('studentPortal.home.utilities.title')}
        hint={t('studentPortal.home.utilities.month', { month })}
        action={
          hasRoom ? (
            <Link to={ROUTE_PATHS.studentUtilities} className="student-home-link shrink-0">
              {t('studentPortal.home.utilities.detail')}
            </Link>
          ) : undefined
        }
      />
      {usage.pending ? (
        <div className="grid grid-cols-2 gap-2.5">
          <Skeleton className="h-[92px] w-full rounded-xl" />
          <Skeleton className="h-[92px] w-full rounded-xl" />
        </div>
      ) : usage.error ? (
        <div className="text-app-muted py-4 text-center text-sm">
          <p>{t('studentPortal.home.loadFailed')}</p>
          <button
            type="button"
            onClick={usage.reload}
            className="text-primary mt-1 inline-flex items-center gap-1 font-semibold"
          >
            <RefreshCw size={14} /> {t('studentPortal.home.retry')}
          </button>
        </div>
      ) : (
        <>
          {/* Hai thẻ nhỏ cạnh nhau: điện và nước. */}
          <div className="grid grid-cols-2 gap-2.5">
            {rows.map((row) => (
              <div key={row.key} className={`student-home-meter ${row.tone}`}>
                <div className="flex items-center gap-2">
                  <span className="student-home-meter-icon">{row.icon}</span>
                  <span className="text-app-muted text-[13px] font-medium">
                    {t(`studentPortal.home.utilities.${row.key}`)}
                  </span>
                </div>
                <p className="text-app mt-2.5 leading-none">
                  <span className="text-2xl font-bold tracking-tight">{row.value}</span>
                  <span className="text-app-muted ml-1 text-[13px]">{row.unit}</span>
                </p>
              </div>
            ))}
          </div>
          {note && (
            <div className="border-app-border text-app-muted mt-auto border-t pt-3 text-center text-sm leading-relaxed">
              <p>{t(`studentPortal.home.utilities.${note}`)}</p>
              <p>{t(`studentPortal.home.utilities.${note}Hint`)}</p>
            </div>
          )}
        </>
      )}
    </section>
  )
}
