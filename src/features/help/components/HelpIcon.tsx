import {
  Bell,
  Building2,
  CalendarDays,
  Cpu,
  CreditCard,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { HelpIconProps } from '../../../common/types'

const ICONS: Record<string, LucideIcon> = {
  campaigns: CalendarDays,
  permissions: ShieldCheck,
  facilities: Building2,
  tariffs: CreditCard,
  'iot-ai': Cpu,
  regulations: Bell,
}

/** Layered vectors stay sharp and inherit the active appearance palette. */
export function HelpIcon({ icon, articleId, tone = 0, compact = false }: HelpIconProps) {
  const Icon = (articleId && ICONS[articleId]) || icon
  return (
    <span
      className={`help-icon help-icon-tone-${tone % 5} ${compact ? 'help-icon-compact' : ''}`}
      aria-hidden="true"
    >
      <span className="help-icon-face">
        <Icon className="help-icon-depth" size={27} strokeWidth={2.5} />
        <Icon
          className="help-icon-front"
          size={27}
          strokeWidth={2.1}
          fill="currentColor"
          fillOpacity={0.16}
        />
      </span>
    </span>
  )
}
