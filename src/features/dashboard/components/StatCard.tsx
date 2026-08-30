import type { StatCardProps } from '../../../common/types'
const tones = {
  primary: 'soft-primary',
  secondary: 'soft-secondary',
  success: 'soft-success',
  accent: 'soft-accent',
  warning: 'soft-warning',
  danger: 'soft-danger',
}
const cards = {
  primary: 'card-primary',
  secondary: 'card-primary',
  success: 'card-success',
  accent: 'card-accent',
  warning: 'card-accent',
  danger: 'card-danger',
}

export function StatCard({
  label,
  value,
  description,
  icon: Icon,
  tone = 'primary',
  badge,
}: StatCardProps) {
  return (
    <article className={`surface-card dashboard-hover rounded-xl p-4 ${cards[tone]}`}>
      <div className="flex items-start justify-between gap-3">
        <div className={`grid h-9 w-9 place-items-center rounded-lg ${tones[tone]}`}>
          <Icon size={19} />
        </div>
        {badge && (
          <span className={`rounded-md px-2 py-1 text-[13px] font-bold ${tones[tone]}`}>
            {badge}
          </span>
        )}
      </div>
      <p className="text-app-muted mt-3 text-[13px] font-semibold uppercase tracking-wider">
        {label}
      </p>
      <div className="mt-1 flex items-end justify-between gap-3">
        <p className="text-app text-[22px] font-semibold tracking-tight">{value}</p>
        <p className="text-app-muted line-clamp-1 pb-0.5 text-right text-[13px]">{description}</p>
      </div>
    </article>
  )
}
