import {
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  Home,
  Hourglass,
  KeyRound,
  Layers,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { RegistrationRecord, ResidencyRecordResponse } from '../../../common/types'
import { formatDate } from '../../../common/utils/date'
import { overviewStateOf } from '../utils/check-in-view'
import './check-in-overview.css'

const CARD = 'border-app-border bg-surface rounded-xl border'

/** Số bước đã xong trên tiến trình Đăng ký → Thanh toán → Nhận phòng. */
function stepOf(
  registration: RegistrationRecord | null,
  residency: ResidencyRecordResponse | null,
) {
  if (residency) return 3
  if (registration?.status === 'paid' || registration?.status === 'approved') return 2
  if (registration?.status === 'pending_payment') return 1
  return 0
}

/** Các chấm "pháo giấy" quanh biểu tượng: vị trí (%), góc xoay, màu theo token hệ thống. */
const CONFETTI = [
  { top: 8, left: 12, rotate: -35, tone: 'ci-tone-primary' },
  { top: 34, left: 2, rotate: 20, tone: 'ci-tone-success' },
  { top: 66, left: 8, rotate: -15, tone: 'ci-tone-warning' },
  { top: 6, left: 82, rotate: 40, tone: 'ci-tone-warning' },
  { top: 36, left: 96, rotate: -25, tone: 'ci-tone-primary' },
  { top: 68, left: 90, rotate: 30, tone: 'ci-tone-success' },
] as const

/** Hình tòa nhà + cây mờ trang trí hai bên thẻ chính (vẽ bằng currentColor). */
function Skyline({ side }: { side: 'left' | 'right' }) {
  const windows = (x: number, y: number, cols: number, rows: number) =>
    Array.from({ length: cols * rows }, (_, i) => (
      <rect
        key={`${x}-${y}-${i}`}
        x={x + (i % cols) * 18}
        y={y + Math.floor(i / cols) * 22}
        width="10"
        height="13"
        rx="1.5"
        fill="var(--color-surface)"
        opacity="0.75"
      />
    ))
  return (
    <svg
      viewBox="0 0 420 260"
      aria-hidden="true"
      className={`ci-skyline ci-skyline-${side} hidden md:block`}
      fill="currentColor"
    >
      <rect x="20" y="70" width="150" height="190" rx="4" />
      <rect x="10" y="60" width="170" height="14" rx="3" />
      {windows(34, 86, 7, 7)}
      <rect x="185" y="120" width="95" height="140" rx="4" />
      {windows(197, 134, 4, 5)}
      <circle cx="300" cy="200" r="34" />
      <circle cx="330" cy="215" r="26" />
      <rect x="306" y="215" width="6" height="45" />
      <circle cx="372" cy="226" r="20" />
      <rect x="0" y="252" width="420" height="8" />
      <path d="M330 40 q8 -6 16 0 q8 -6 16 0" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M362 70 q6 -5 12 0 q6 -5 12 0" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  )
}

/**
 * Màn nhận phòng khi không có biên bản đang chờ. Phân 3 trường hợp:
 * - Đã nhận phòng: có hồ sơ lưu trú đang hiệu lực → chỗ ở hiện tại và lối tắt dùng tiếp.
 * - Đơn đang xử lý: đã đăng ký nhưng BQL chưa tạo biên bản → chỗ đã chọn và bước tiếp theo.
 * - Chưa đăng ký (hoặc đơn bị từ chối / hủy / hết hạn / đã trả phòng) → hướng dẫn và nút đăng ký.
 * Bố cục: header có biểu tượng, thẻ trạng thái lớn ở giữa, thẻ chỗ ở, hàng 3 thẻ lối tắt/bước.
 */
export function CheckInStatusOverview({
  residency,
  registration,
}: {
  residency: ResidencyRecordResponse | null
  registration: RegistrationRecord | null
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const state = overviewStateOf(residency, registration)
  const inProgress = state === 'processing'
  const step = stepOf(inProgress ? registration : null, residency)
  const date = (value?: string | null) => (value ? formatDate(new Date(value)) : '—')

  const hero: Record<typeof state, { icon: LucideIcon; tone: string }> = {
    checkedIn: { icon: Check, tone: 'ci-tone-success' },
    processing: { icon: Hourglass, tone: 'ci-tone-warning' },
    notRegistered: { icon: ClipboardList, tone: 'ci-tone-primary' },
  }
  const Hero = hero[state].icon

  const place = residency
    ? {
        building: residency.buildingName,
        floor: residency.floorName,
        room: residency.roomCode,
        bed: residency.bedCode,
      }
    : inProgress && registration
      ? {
          building: registration.buildingName,
          floor: registration.floorName,
          room: registration.roomCode,
          bed: registration.bedCode,
        }
      : null

  const steps = [
    { key: 'register', icon: ClipboardList, tone: 'ci-tone-primary' },
    { key: 'payment', icon: CreditCard, tone: 'ci-tone-primary' },
    { key: 'checkIn', icon: KeyRound, tone: 'ci-tone-primary' },
  ] as const

  const description =
    state === 'checkedIn'
      ? t('checkIn.overview.checkedIn.description', { date: date(residency?.effectiveDate) })
      : state === 'processing'
        ? t(`checkIn.overview.processing.${registration!.status}`)
        : registration
          ? t('checkIn.overview.notRegistered.previous', {
              status: t(`dormRegistration.registrationStatus.${registration.status}`),
            })
          : t('checkIn.overview.notRegistered.description')

  // Hàng thẻ dưới cùng: đã nhận phòng → lối tắt; chưa → 3 bước để nhận phòng kèm gợi ý.
  const bottomCards =
    state === 'checkedIn'
      ? [
          {
            key: 'record',
            icon: FileText,
            tone: 'ci-tone-primary',
            path: ROUTE_PATHS.studentResidencyRecord,
          },
          {
            key: 'utilities',
            icon: Zap,
            tone: 'ci-tone-primary',
            path: ROUTE_PATHS.studentUtilities,
          },
          {
            key: 'requests',
            icon: Wrench,
            tone: 'ci-tone-primary',
            path: ROUTE_PATHS.studentRequests,
          },
        ].map((item) => ({
          ...item,
          title: t(`checkIn.overview.shortcuts.${item.key}.title`),
          hint: t(`checkIn.overview.shortcuts.${item.key}.hint`),
        }))
      : steps.map((item, index) => ({
          ...item,
          path: index === 0 ? ROUTE_PATHS.studentRegisterDorm : null,
          title: `${index + 1}. ${t(`checkIn.overview.steps.${item.key}`)}`,
          hint: t(`checkIn.overview.stepHints.${item.key}`),
        }))

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px]">
      {/* Header: ô biểu tượng + tiêu đề + mô tả ngắn */}
      {/* Header cùng kiểu các màn sinh viên khác: chỉ tiêu đề, cao h-14. */}
      <header className="flex h-14 shrink-0 items-center">
        <h1 className="text-app text-[22px] font-semibold">{t('checkIn.title')}</h1>
      </header>

      {/* Thẻ trạng thái: biểu tượng có pháo giấy, tiêu đề, mô tả, tiến trình 3 bước, nút chính */}
      <section
        className={`${CARD} ci-hero motion-rise flex shrink-0 flex-col items-center px-5 pt-7 pb-8 text-center sm:px-10`}
      >
        <Skyline side="left" />
        <Skyline side="right" />
        <div className={`${hero[state].tone} relative px-8`}>
          {state === 'checkedIn' &&
            CONFETTI.map((dot, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={`${dot.tone} ci-confetti`}
                style={
                  {
                    top: `${dot.top}%`,
                    left: `${dot.left}%`,
                    transform: `rotate(${dot.rotate}deg)`,
                    background: 'var(--stat-tone)',
                    '--ci-from-x': `${dot.left < 50 ? 18 : -18}px`,
                    '--ci-from-y': '10px',
                  } as CSSProperties
                }
              />
            ))}
          <span className="ci-badge">
            <span className="ci-badge-core">
              <Hero size={30} strokeWidth={2.5} aria-hidden="true" />
            </span>
          </span>
        </div>
        <h2 className="text-app mt-4 text-lg font-semibold">
          {t(`checkIn.overview.${state}.title`)}
        </h2>
        <p className="text-app-muted mt-1.5 max-w-xl text-[14px] leading-relaxed">{description}</p>

        <ol className="mt-6 flex w-full max-w-xl items-start">
          {steps.map(({ key }, index) => {
            const done = index < step
            const current = index === step
            return (
              <li key={key} className={`flex items-start ${index < 2 ? 'flex-1' : ''}`}>
                <div className="flex w-20 flex-col items-center gap-2">
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-full ${done ? 'bg-primary text-on-primary' : current ? 'ring-primary text-primary bg-surface ring-2' : 'bg-surface-muted text-app-muted'}`}
                  >
                    {done ? <Check size={17} strokeWidth={3} /> : index + 1}
                  </span>
                  <span
                    className={`text-[13px] ${done || current ? 'text-primary font-medium' : 'text-app-muted'}`}
                  >
                    {t(`checkIn.overview.steps.${key}`)}
                  </span>
                </div>
                {index < 2 && (
                  <span
                    className={`mt-[17px] h-0.5 flex-1 rounded-full ${index < step ? 'bg-primary' : 'bg-app-border'}`}
                  />
                )}
              </li>
            )
          })}
        </ol>

        <button
          type="button"
          onClick={() =>
            navigate(
              state === 'checkedIn'
                ? ROUTE_PATHS.studentResidencyRecord
                : ROUTE_PATHS.studentRegisterDorm,
            )
          }
          className="bg-primary text-on-primary interactive-primary focus-token mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 font-semibold shadow-sm"
        >
          {state === 'checkedIn' ? <FileText size={17} /> : <ClipboardList size={17} />}
          {t(`checkIn.overview.${state}.action`)}
          <ChevronRight size={17} />
        </button>
      </section>

      {/* Chỗ ở: 4 ô màu (tòa, tầng, phòng, giường) + ngày bắt đầu / kết thúc */}
      {place && (
        <section className={`${CARD} motion-rise shrink-0 p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-app text-sm font-semibold">
              {t(
                state === 'checkedIn'
                  ? 'checkIn.overview.yourPlace'
                  : 'checkIn.overview.chosenPlace',
              )}
            </h3>
            <span className="text-app-muted flex items-center gap-1.5 text-[12px]">
              <Home size={14} aria-hidden="true" />
              {t(
                state === 'checkedIn'
                  ? 'checkIn.overview.currentPlaceHint'
                  : 'checkIn.overview.chosenPlaceHint',
              )}
            </span>
          </div>

          <dl className="motion-stagger mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(
              [
                ['building', Building2, place.building, 'ci-tone-primary'],
                ['floor', Layers, place.floor, 'ci-tone-primary'],
                ['room', KeyRound, place.room, 'ci-tone-primary'],
                ['bed', BedDouble, place.bed, 'ci-tone-primary'],
              ] as const
            ).map(([key, Icon, value, tone]) => (
              <div
                key={key}
                className={`${tone} ci-tile flex items-center gap-3 rounded-xl px-3 py-3`}
              >
                <span className="ci-tile-icon grid h-11 w-11 shrink-0 place-items-center rounded-full">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-app-muted text-[12px]">
                    {t(`checkIn.overview.fields.${key}`)}
                  </dt>
                  <dd className="text-app truncate text-[17px] font-bold">{value || '—'}</dd>
                </div>
              </div>
            ))}
          </dl>

          {residency && (
            <dl className="border-app-border mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2 sm:divide-x sm:divide-[var(--color-app-border)]">
              {(
                [
                  ['startDate', residency.effectiveDate],
                  ['endDate', residency.expectedEndDate],
                ] as const
              ).map(([key, value]) => (
                <div key={key} className="flex items-center gap-3 sm:px-3 first:sm:pl-1">
                  <CalendarDays size={18} className="text-primary shrink-0" aria-hidden="true" />
                  <dt className="text-app-muted">{t(`checkIn.overview.fields.${key}`)}</dt>
                  <dd className="text-app ml-auto text-[14px] font-bold">{date(value)}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      {/* Hàng 3 thẻ: lối tắt (đã nhận phòng) hoặc các bước nhận phòng */}
      <section className="motion-stagger grid shrink-0 gap-3 md:grid-cols-3">
        {bottomCards.map(({ key, icon: Icon, tone, path, title, hint }, index) => {
          const done = state !== 'checkedIn' && index < step
          const content = (
            <>
              <span
                className={`${tone} ci-tile-icon grid h-12 w-12 shrink-0 place-items-center rounded-xl`}
              >
                {done ? <Check size={20} strokeWidth={3} /> : <Icon size={21} aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-app block text-sm font-semibold">{title}</span>
                <span className="text-app-muted mt-0.5 block">{hint}</span>
              </span>
            </>
          )
          return path ? (
            <button
              key={key}
              type="button"
              onClick={() => navigate(path)}
              className={`${CARD} interactive-muted focus-token group flex items-center gap-4 p-4 text-left`}
            >
              {content}
              <ChevronRight
                size={18}
                className="text-app-muted shrink-0 transition-transform group-hover:translate-x-0.5"
              />
            </button>
          ) : (
            <div
              key={key}
              className={`${CARD} flex items-center gap-4 p-4 ${done ? 'opacity-60' : ''}`}
            >
              {content}
            </div>
          )
        })}
      </section>
    </div>
  )
}
