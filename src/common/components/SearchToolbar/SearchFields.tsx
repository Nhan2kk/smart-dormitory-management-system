import { useContext, type ReactNode } from 'react'
import { InlineSearchFieldContext } from './inline-search-field-context'
import { useTranslation } from 'react-i18next'
import { Dropdown, type DropdownOption } from '../Dropdown/Dropdown'
import { DateRangePicker } from '../DateTimePicker'

/** Nhãn + ô nhập trong hộp thoại tìm kiếm nâng cao, hoặc chỉ ô nhập khi nằm trên thanh tìm kiếm. */
export function SearchField({
  label,
  children,
  wide = false,
}: {
  label: ReactNode
  children: ReactNode
  /** Chiếm cả 2 cột. */
  wide?: boolean
}) {
  const inline = useContext(InlineSearchFieldContext)
  if (inline)
    return (
      <div
        title={typeof label === 'string' ? label : undefined}
        className={`text-app min-w-0 ${wide ? 'w-full sm:w-auto' : 'w-full sm:w-48'}`}
      >
        {children}
      </div>
    )
  return (
    <div className={`text-app-muted grid gap-1 ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="text-[13px] font-medium">{label}</span>
      {children}
    </div>
  )
}

export function SearchSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: ReactNode
  value: string
  options: DropdownOption[]
  onChange: (value: string) => void
}) {
  return (
    <SearchField label={label}>
      <Dropdown value={value} onChange={onChange} options={options} className="text-app" />
    </SearchField>
  )
}

/** Khoảng ngày (từ – đến) dùng chung. */
export function SearchDateRange({
  label,
  from,
  to,
  onFromChange,
  onToChange,
  type = 'date',
  selectionMode = 'range',
}: {
  label: ReactNode
  from: string
  to: string
  onFromChange: (value: string) => void
  onToChange: (value: string) => void
  type?: 'date' | 'month'
  selectionMode?: 'range' | 'single'
}) {
  const { t } = useTranslation()
  const inputClass =
    'border-app-border bg-surface text-app h-[var(--control-height)] min-w-0 flex-1 rounded-[var(--control-radius)] border px-2 outline-none focus:ring-2 focus:ring-primary/30'
  return (
    <SearchField label={label} wide>
      {type === 'date' ? (
        <DateRangePicker
          from={from}
          to={to}
          onFromChange={onFromChange}
          onToChange={onToChange}
          selectionMode={selectionMode}
          ariaLabel={typeof label === 'string' ? label : undefined}
        />
      ) : (
        <div className="flex items-center gap-2">
          <input
            type={type}
            value={from}
            max={to || undefined}
            onChange={(event) => onFromChange(event.target.value)}
            aria-label={t('searchToolbar.from')}
            className={inputClass}
          />
          <span className="text-app-muted">→</span>
          <input
            type={type}
            value={to}
            min={from || undefined}
            onChange={(event) => onToChange(event.target.value)}
            aria-label={t('searchToolbar.to')}
            className={inputClass}
          />
        </div>
      )}
    </SearchField>
  )
}
