import { ChevronDown, Check, Search, type LucideIcon } from 'lucide-react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FloatingLayer } from '../FloatingLayer/FloatingLayer'

/** Ô chọn có nhiều hơn số lựa chọn này thì tự hiện ô tìm kiếm. */
const SEARCHABLE_THRESHOLD = 5

/** Chuẩn hóa để tìm không phân biệt hoa thường và dấu tiếng Việt ("cong nghe" khớp "Công nghệ"). */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()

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
  /** Hiện ô tìm kiếm trong danh sách; mặc định bật khi có hơn 5 lựa chọn. */
  searchable?: boolean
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
  searchable = options.length > SEARCHABLE_THRESHOLD,
}: DropdownProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const close = useCallback(() => {
    setIsOpen(false)
    setQuery('')
  }, [])

  const selectedOption = options.find((opt) => String(opt.value) === String(value))
  const needle = searchable ? normalize(query) : ''
  const visibleOptions = needle
    ? options.filter((opt) => normalize(opt.label).includes(needle))
    : options

  return (
    <div className={`relative ${className}`}>
      <button
        ref={setAnchor}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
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
        {searchable && (
          <div className="bg-surface sticky top-0 z-10 -mx-1 -mt-1 mb-1 p-1">
            <div className="border-app-border flex items-center gap-2 rounded-lg border px-2 focus-within:ring-2 focus-within:ring-app-border">
              <Search size={14} className="text-app-muted shrink-0" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return
                  event.preventDefault()
                  const first = visibleOptions.find((opt) => !opt.disabled)
                  if (!first) return
                  onChange(String(first.value))
                  close()
                }}
                placeholder={t('common.dropdownSearch')}
                aria-label={t('common.dropdownSearch')}
                className="text-app min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none"
              />
            </div>
          </div>
        )}
        {searchable && visibleOptions.length === 0 && (
          <div className="text-app-muted px-3 py-2 text-sm">{t('common.dropdownNoMatch')}</div>
        )}
        {visibleOptions.map((opt) => {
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
                close()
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
