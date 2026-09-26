import type { LucideIcon } from 'lucide-react'
import { CircleUserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import type { StudentAccountProfile } from '../../../common/types'

export function ProfileSection({
  title,
  icon: Icon,
  children,
  className = '',
  contentClassName = '',
  embedded = false,
}: {
  title: string
  icon: LucideIcon
  children: ReactNode
  className?: string
  contentClassName?: string
  embedded?: boolean
}) {
  return (
    <section
      className={
        embedded
          ? `border-app-border min-w-0 border-b py-3 last:border-b-0 last:pb-0 ${className}`
          : `border-app-border bg-surface rounded-xl border p-3 ${className}`
      }
    >
      <h2 className="text-app mb-2.5 flex items-center gap-2 text-sm font-semibold">
        <span className="soft-primary grid h-6 w-6 place-items-center rounded-lg">
          <Icon size={15} />
        </span>
        {title}
      </h2>
      <div className={contentClassName}>{children}</div>
    </section>
  )
}

export function ProfileAvatar({
  profile,
  previewUrl,
  className = 'h-28 w-28',
}: {
  profile: StudentAccountProfile
  previewUrl?: string
  /** Kích thước avatar (class Tailwind h-/w-), mặc định 112px. */
  className?: string
}) {
  return (
    <div
      className={`soft-secondary ring-surface grid place-items-center overflow-hidden rounded-full ring-4 ${className}`}
    >
      {previewUrl || profile.avatarUrl ? (
        <img
          src={previewUrl ?? profile.avatarUrl}
          alt={profile.fullName}
          className="h-full w-full object-cover"
        />
      ) : (
        <CircleUserRound className="h-[56%] w-[56%]" strokeWidth={1.3} />
      )}
    </div>
  )
}

export function ProfileField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-surface-muted/60 min-w-0 rounded-lg px-2.5 py-1.5 xl:bg-transparent xl:p-0">
      <span className="text-app-muted block text-xs xl:text-[13px]">{label}</span>
      {children}
    </div>
  )
}
