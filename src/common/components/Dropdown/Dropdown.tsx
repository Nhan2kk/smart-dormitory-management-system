import { ChevronDown, Check, type LucideIcon } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

export interface DropdownOption {
  value: string
  label: string
}

export interface DropdownProps {
  value: string
  onChange: (value: string) => void
  options: DropdownOption[]
  className?: string
  placeholder?: string
  placement?: 'bottom' | 'top'
  icon?: LucideIcon
}

export function Dropdown({
  value,
  onChange,
  options,
  className = '',
  placeholder = 'Chọn...',
  placement = 'bottom',
  icon: Icon,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectedOption = options.find((opt) => String(opt.value) === String(value))

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-full w-full items-center justify-between gap-3 rounded-xl border border-app-border bg-surface py-2 pr-4 pl-3 text-sm text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
      >
        <div className="flex items-center gap-3 truncate">
          {Icon && (
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-app-border bg-surface shadow-sm">
              <Icon size={14} className="text-app-muted" />
            </div>
          )}
          <span className="truncate font-medium">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          size={14}
          className={`shrink-0 text-app-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute left-0 z-50 w-full min-w-max overflow-y-auto rounded-xl border border-app-border bg-surface p-1 shadow-lg max-h-60 ${
            placement === 'top' ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value)
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(String(opt.value))
                  setIsOpen(false)
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  isSelected
                    ? 'bg-accent/20 font-semibold text-app'
                    : 'text-app-muted hover:bg-secondary/25 hover:text-app'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check size={14} className="text-app ml-2" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
