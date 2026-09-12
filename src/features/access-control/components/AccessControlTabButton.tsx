import type { ReactNode } from 'react'

type AccessControlTabButtonProps = {
  active: boolean
  onClick: () => void
  icon: ReactNode
  children: ReactNode
}

export function AccessControlTabButton({
  active,
  onClick,
  icon,
  children,
}: AccessControlTabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${active ? 'border-primary text-primary' : 'border-transparent text-app-muted'} flex items-center gap-2 border-b-2 px-2 py-3 font-semibold`}
    >
      {icon}
      {children}
    </button>
  )
}
