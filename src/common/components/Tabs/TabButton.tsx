import type { KeyboardEvent } from 'react'
import type { TabButtonProps } from '../../types'
import './tabs.css'

export function TabButton({
  active,
  className = '',
  children,
  onKeyDown,
  type = 'button',
  ...props
}: TabButtonProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
      return
    const group = event.currentTarget.closest('[role="tablist"]')
    if (!group) return
    const tabs = Array.from(
      group.querySelectorAll<HTMLButtonElement>(
        '[role="tab"]:not(:disabled):not([aria-disabled="true"])',
      ),
    ).filter((tab) => tab.closest('[role="tablist"]') === group)
    const index = tabs.indexOf(event.currentTarget)
    if (index < 0) return
    const rtl = getComputedStyle(group).direction === 'rtl'
    const step = (event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1)
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (index + step + tabs.length) % tabs.length
    event.preventDefault()
    tabs[next]?.focus()
    tabs[next]?.click()
  }
  return (
    <button
      {...props}
      type={type}
      role="tab"
      aria-selected={active}
      tabIndex={active ? 0 : -1}
      onKeyDown={handleKeyDown}
      className={`app-tab ${className}`}
    >
      {children}
    </button>
  )
}
