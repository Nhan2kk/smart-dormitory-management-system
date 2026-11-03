import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  GraduationCap,
  Home,
  Info,
  LoaderCircle,
  ShieldAlert,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import heroPortrait from '../../../assets/images/dormitory-welcome-illustration.jpg'
import heroBuilding from '../../../assets/images/dormitory-login-hero-wide.jpg'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { StudentAvatar } from '../../../common/layouts/student-portal/StudentAvatar'
import { Skeleton } from '../../../common/components/Motion'
import { formatDate } from '../../../common/utils/date'
import type { ResidencyRecordResponse } from '../../../common/types'
import type { StudentHomeState } from '../utils/home-state'

type Props = {
  state: StudentHomeState
  loading: boolean
  name: string
  avatarUrl?: string
  residence: ResidencyRecordResponse | null
  yearOfStudy: number | null
  years: number[]
  campaignOpen: boolean
}

/** Phần đầu trang chủ: tiêu đề, thẻ chào theo trạng thái lưu trú và cụm ảnh ký túc xá. */
export function HomeHero(props: Props) {
  const { t } = useTranslation()
  const { state } = props
  return (
    <section className="student-home-hero">
      <div className="student-home-hero-copy">
        <h1 className="student-home-headline">
          {t('studentPortal.home.headline')
            .split('\n')
            .map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
        </h1>
        {props.loading ? (
          <Skeleton className="mt-4 h-5 w-80 max-w-full" />
        ) : (
          <p className="text-app mt-3 max-w-lg text-[15px] leading-relaxed">
            {t(`studentPortal.home.intro.${state}`)}
          </p>
        )}
        <GreetingCard {...props} />
      </div>

      <div className="student-home-hero-art" aria-hidden>
        <span className="student-home-blob student-home-blob-a" />
        <span className="student-home-blob student-home-blob-b" />
        <div className="student-home-building">
          <img src={heroBuilding} alt="" />
        </div>
        <div className="student-home-arch">
          <div className="student-home-portrait">
            <img src={heroPortrait} alt="" />
          </div>
          <div className="student-home-seal">
            {(t('studentPortal.home.heroBadge', { returnObjects: true }) as string[]).map(
              (word) => (
                <span key={word}>{word}</span>
              ),
            )}
            <span className="student-home-seal-line" />
          </div>
        </div>
      </div>
    </section>
  )
}

function GreetingCard({
  state,
  loading,
  name,
  avatarUrl,
  residence,
  yearOfStudy,
  years,
  campaignOpen,
}: Props) {
  const { t } = useTranslation()
  const yearText = years
    .map((year) => t('studentPortal.home.yearList', { years: year }))
    .join(t('studentPortal.home.and'))
  const badge =
    state === 'resident' ? (
      <span className="student-home-badge is-success">
        <CheckCircle2 size={16} /> {t('studentPortal.home.badge.resident')}
      </span>
    ) : state === 'notEligible' && yearOfStudy ? (
      <span className="student-home-badge is-neutral">
        <GraduationCap size={16} />{' '}
        {t('studentPortal.home.badge.yearOfStudy', { year: yearOfStudy })}
      </span>
    ) : state === 'pending' ? (
      <span className="student-home-badge is-primary">
        <LoaderCircle size={16} /> {t('studentPortal.home.badge.pending')}
      </span>
    ) : (
      <span className="student-home-badge is-warning">
        <Info size={16} /> {t('studentPortal.home.badge.notRegistered')}
      </span>
    )

  return (
    <div className="student-home-card student-home-greeting">
      <div className="flex items-center gap-[14px]">
        <StudentAvatar
          name={name}
          url={avatarUrl}
          size="h-12 w-12"
          className="ring-4 ring-white/70"
        />
        <div className="min-w-0 flex-1">
          <p className="text-app text-sm">{t('studentPortal.home.hello')}</p>
          <p className="text-primary text-[22px] leading-7 font-bold break-words">{name}</p>
          {/* Dưới cỡ xl: trạng thái xuống dưới tên để tên không bị bẻ nhiều dòng. */}
          {!loading && <span className="mt-2 flex xl:hidden">{badge}</span>}
        </div>
        {!loading && <span className="hidden shrink-0 xl:flex">{badge}</span>}
      </div>
      <div className="border-app-border my-4 border-t" />
      {loading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      ) : state === 'resident' && residence ? (
        <div className="space-y-[14px]">
          <InfoRow icon={<BedDouble size={22} />}>
            <p className="text-app text-[15px] font-semibold">
              {t('studentPortal.home.room', { room: residence.roomCode })}
            </p>
            <p className="text-app-muted text-sm">
              {t('studentPortal.home.roomDetail', {
                building: residence.buildingName ?? '—',
                floor: residence.floorName ?? '—',
                bed: residence.bedCode ?? '—',
              })}
            </p>
          </InfoRow>
          <InfoRow icon={<CalendarDays size={22} />}>
            <p className="text-app text-[15px] font-semibold">
              {t('studentPortal.home.stayPeriod')}
            </p>
            <p className="text-app-muted text-sm">
              {formatDate(residence.stayStartDate ?? residence.effectiveDate)} –{' '}
              {formatDate(residence.expectedEndDate)}
            </p>
          </InfoRow>
        </div>
      ) : state === 'notEligible' ? (
        <>
          <div className="student-home-alert">
            <ShieldAlert size={22} className="text-warning shrink-0" />
            <div>
              <p className="text-primary text-[15px] font-bold">
                {t('studentPortal.home.notEligibleTitle')}
              </p>
              {yearText && (
                <p className="text-app mt-1 text-sm">
                  {t('studentPortal.home.notEligibleAudience', { years: yearText })}
                </p>
              )}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to={ROUTE_PATHS.studentRegisterDorm} className="student-home-cta">
              {t('studentPortal.home.viewConditions')} <ArrowRight size={16} />
            </Link>
            <Link
              to={ROUTE_PATHS.studentRequests}
              className="text-primary text-sm font-medium underline underline-offset-4"
            >
              {t('studentPortal.home.contactManager')}
            </Link>
          </div>
        </>
      ) : (
        <>
          <InfoRow icon={<Home size={22} />}>
            <p className="text-primary text-[15px] font-bold">
              {t(
                state === 'pending'
                  ? 'studentPortal.home.pendingTitle'
                  : 'studentPortal.home.notRegisteredTitle',
              )}
            </p>
            <p className="text-app-muted text-sm">
              {t(
                state === 'pending'
                  ? 'studentPortal.home.pendingHint'
                  : campaignOpen
                    ? 'studentPortal.home.notRegisteredHint'
                    : 'studentPortal.home.noCampaignHint',
              )}
            </p>
          </InfoRow>
          <Link
            to={ROUTE_PATHS.studentRegisterDorm}
            className="student-home-cta mt-4 w-full justify-center"
          >
            {t(
              state === 'pending'
                ? 'studentPortal.home.trackApplication'
                : 'studentPortal.home.registerNow',
            )}
            <ArrowRight size={16} />
          </Link>
          {state !== 'pending' && (
            <Link
              to={ROUTE_PATHS.studentHelp}
              className="text-primary mt-2.5 block text-center text-sm font-medium underline underline-offset-4"
            >
              {t('studentPortal.home.viewGuide')}
            </Link>
          )}
        </>
      )}
    </div>
  )
}

function InfoRow({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-start gap-[14px]">
      <span className="text-primary mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
