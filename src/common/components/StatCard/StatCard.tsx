import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react'
import type { ReactNode } from 'react'
import type { StatCardProps, StatCardTone, StatCardTrend } from '../../types'
import '../Motion/motion.css'

const TONE_CLASS: Record<StatCardTone, string> = {
  primary: 'stat-tone-primary',
  blue: 'stat-tone-blue',
  green: 'stat-tone-green',
  orange: 'stat-tone-orange',
  red: 'stat-tone-red',
  violet: 'stat-tone-violet',
  neutral: 'stat-tone-neutral',
}

function trendTone({ value, positiveIsGood = true }: StatCardTrend): StatCardTone {
  if (value === 0) return 'neutral'
  return value > 0 === positiveIsGood ? 'green' : 'red'
}

function Pill({ tone, children }: { tone?: StatCardTone; children: ReactNode }) {
  return (
    <span
      className={`stat-card-pill ${tone ? TONE_CLASS[tone] : ''} inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-medium`}
    >
      {children}
    </span>
  )
}

/** Sóng trang trí mờ ở góc dưới phải, dùng `currentColor` nên đổi màu theo tone. */
function Wave() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 80"
      preserveAspectRatio="none"
      className="stat-card-wave pointer-events-none absolute right-0 bottom-0 -z-10 h-[55%] w-[70%]"
    >
      <path
        d="M0 80 C60 75 90 40 140 30 C170 24 190 10 200 0 L200 80 Z"
        fill="currentColor"
        opacity="0.1"
      />
      <path
        d="M40 80 C90 74 120 52 160 46 C180 43 194 34 200 26 L200 80 Z"
        fill="currentColor"
        opacity="0.12"
      />
    </svg>
  )
}

/** Thẻ thống kê dùng chung: icon + nhãn, giá trị lớn và 0–2 thông tin phụ. */
export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'blue',
  unit,
  trend,
  note,
  meta,
  size = 'md',
  loading = false,
  onClick,
  active = false,
  decoration = true,
  className = '',
}: StatCardProps) {
  const compact = size === 'sm'
  const NoteIcon = note?.icon
  const TrendIcon = !trend || trend.value === 0 ? ArrowRight : trend.value > 0 ? ArrowUp : ArrowDown

  // Bố cục: icon căn giữa dọc bên trái; bên phải mỗi thông tin một dòng: nhãn, giá trị, dòng phụ.
  const extra =
    trend || note ? (
      trend ? (
        <Pill tone={trendTone(trend)}>
          <TrendIcon size={13} className="shrink-0" />
          <span className="truncate">
            <span className="font-semibold">{Math.abs(trend.value)}%</span>
            {trend.label && <> {trend.label}</>}
          </span>
        </Pill>
      ) : (
        note && (
          <Pill tone={note.tone}>
            {NoteIcon && <NoteIcon size={13} className="shrink-0" />}
            <span className="truncate">{note.text}</span>
          </Pill>
        )
      )
    ) : null

  const content = (
    <>
      {decoration && <Wave />}
      <span
        className={`stat-card-icon grid shrink-0 place-items-center rounded-xl ${compact ? 'h-10 w-10' : 'h-12 w-12'}`}
      >
        <Icon size={compact ? 20 : 24} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-app-muted truncate text-[13px] font-medium">{label}</span>
        {loading ? (
          // Skeleton dùng cùng cỡ chữ/khoảng cách với giá trị thật để khi có dữ liệu không bị nhảy.
          <span className="mt-1 flex" aria-hidden="true">
            <span className="motion-skeleton text-[22px] leading-tight font-bold text-transparent select-none">
              000.000
            </span>
          </span>
        ) : (
          <span className="mt-1 flex min-w-0 items-baseline gap-1">
            <strong className="text-app truncate text-[22px] leading-tight font-bold tracking-tight">
              {value}
            </strong>
            {unit && <span className="text-app-muted text-[13px] font-medium">{unit}</span>}
          </span>
        )}
        {extra && (
          <div className="mt-1.5 flex min-w-0">
            {loading ? (
              <span
                aria-hidden="true"
                className="motion-skeleton inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-medium text-transparent select-none"
              >
                00,00 kWh
              </span>
            ) : (
              extra
            )}
          </div>
        )}
        {meta && meta.length > 0 && !loading && (
          <dl className="text-app-muted mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px]">
            {meta.slice(0, 2).map((item, index) => (
              <div key={index} className="flex items-center gap-1">
                <dt>{item.label}</dt>
                <dd className="text-app font-semibold">{item.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </>
  )

  const classes = `stat-card ${TONE_CLASS[tone]} ${active ? 'is-active' : ''} flex min-w-0 items-center gap-3 rounded-xl text-left ${compact ? 'p-3' : 'px-4 py-3.5'} ${className}`

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={`${classes} is-clickable focus-visible:ring-primary/40 focus-visible:ring-2 focus-visible:outline-none`}
      >
        {content}
      </button>
    )
  }
  return <article className={classes}>{content}</article>
}
