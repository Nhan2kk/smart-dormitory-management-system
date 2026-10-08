import type { ButtonProps } from '../../types'
const variants = {
  primary: 'bg-primary text-on-primary disabled:opacity-50',
  secondary: 'border border-app-border bg-surface text-app interactive-muted',
  danger: 'soft-danger',
  sidebar: 'btn-sidebar',
}
export function Button({ children, variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
