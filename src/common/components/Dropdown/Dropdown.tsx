import { ChevronDown, Check, type LucideIcon } from 'lucide-react'
import { useCallback, useState } from 'react'
import { FloatingLayer } from '../FloatingLayer/FloatingLayer'

export interface DropdownOption {
  value: string
  label: string
  disabled?: boolean
}

export interface DropdownProps {
  value: string
  onChange: (value: string) => void
  options: DropdownOption[]
  className?: string
  placeholder?: string
  placement?: 'bottom' | 'top'
  icon?: LucideIcon
  /** Nhãn đứng trước giá trị trên nút chọn (vd "Nguồn:"); danh sách lựa chọn không hiện nhãn này. */
  prefix?: string
  /** Nhãn cho trình đọc màn hình khi ô chọn không có nhãn hiển thị. */
  ariaLabel?: string
}

export function Dropdown({
  value,
  onChange,
  options,
  className = '',
  placeholder = 'Chọn...',
  placement = 'bottom',
  icon: Icon,
  prefix,
  ariaLabel,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const close = useCallback(() => setIsOpen(false), [])

  const selectedOption = options.find((opt) => String(opt.value) === String(value))

  return (
    <div className={`relative ${className}`}>
      <button
        ref={setAnchor}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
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
            {prefix && <span className="font-normal">{prefix} </span>}
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          size={14}
          className={`shrink-0 text-app-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <FloatingLayer
        anchor={anchor}
        open={isOpen}
        onClose={close}
        placement={placement === 'top' ? 'top-start' : 'bottom-start'}
        matchAnchorWidth
        role="listbox"
        className="max-h-60 min-w-max rounded-xl p-1"
      >
        {options.map((opt) => {
          const isSelected = String(opt.value) === String(value)
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              disabled={opt.disabled}
              onClick={() => {
                if (opt.disabled) return
                onChange(String(opt.value))
                setIsOpen(false)
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                isSelected
                  ? 'bg-accent/20 font-semibold text-app'
                  : opt.disabled
                    ? 'cursor-not-allowed text-app-muted opacity-50'
                    : 'text-app-muted hover:bg-secondary/25 hover:text-app'
              }`}
            >
              <span className="truncate">{opt.label}</span>
              {isSelected && <Check size={14} className="text-app ml-2" />}
            </button>
          )
        })}
      </FloatingLayer>
    </div>
  )
}
