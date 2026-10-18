import type { LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

/**
 * Thẻ cài đặt: ô biểu tượng lớn + tiêu đề + mô tả, nội dung bên dưới. Dùng chung cho mọi nhóm tùy
 * chọn của trang Cài đặt để các thẻ có cùng nhịp khoảng cách.
 */
export function SettingsCard({
  icon: Icon,
  title,
  description,
  className = '',
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={`border-app-border bg-surface min-w-0 rounded-2xl border p-4 sm:p-5 ${className}`}
    >
      <header className="mb-4 flex items-center gap-3">
        <span className="soft-primary grid size-11 shrink-0 place-items-center rounded-xl">
          <Icon size={21} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-app text-[15px] font-semibold">{title}</h2>
          <p className="text-app-muted mt-0.5 text-[13px]">{description}</p>
        </div>
      </header>
      {children}
    </section>
  )
}

/** Nhóm tùy chọn trong thẻ: nhãn đậm + nội dung. */
export function SettingGroup({
  label,
  className = '',
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <p className="text-app mb-2 text-[13px] font-semibold">{label}</p>
      {children}
    </div>
  )
}

/**
 * Các nhóm đặt cạnh nhau, ngăn bằng đường kẻ dọc trên màn rộng (xếp chồng, kẻ ngang trên màn hẹp).
 * `columns` là class lưới, ví dụ `lg:grid-cols-[auto_1fr]`.
 */
export function SettingGroups({ columns, children }: { columns: string; children: ReactNode }) {
  return (
    <div
      className={`divide-app-border grid gap-4 max-lg:divide-y lg:gap-0 lg:divide-x ${columns} max-lg:[&>*:not(:first-child)]:pt-4 lg:[&>*]:px-5 lg:[&>*:first-child]:pl-0 lg:[&>*:last-child]:pr-0`}
    >
      {children}
    </div>
  )
}

/** Nút lựa chọn (một trong nhiều): viền + nền nhạt màu chính khi đang chọn. */
export function OptionButton({
  selected,
  onClick,
  stacked = false,
  className = '',
  style,
  children,
}: {
  selected: boolean
  onClick: () => void
  /** Biểu tượng nằm trên nhãn (ô vuông) thay vì cạnh nhãn. */
  stacked?: boolean
  className?: string
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      style={style}
      className={`flex items-center justify-center rounded-xl border text-[13px] font-semibold transition-[color,background-color,border-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${stacked ? 'min-h-[76px] flex-col gap-2 px-2 py-3' : 'min-h-12 gap-2 px-3'} ${selected ? 'option-selected' : 'border-app-border bg-surface text-app interactive-muted'} ${className}`}
    >
      {children}
    </button>
  )
}

/** Một dòng bật/tắt: biểu tượng + nhãn (+ mô tả) + công tắc (role="switch", bấm cả dòng được). */
export function SwitchRow({
  icon: Icon,
  label,
  description,
  checked,
  onChange,
}: {
  icon: LucideIcon
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="text-app interactive-muted flex items-center gap-3 rounded-lg px-2 py-2 text-left text-[13px] focus-visible:outline-2 focus-visible:outline-primary"
    >
      <Icon size={17} className="text-app-muted shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {description && <span className="text-app-muted block text-xs">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ${checked ? 'bg-primary' : 'bg-app-border'}`}
      >
        <span
          className={`bg-surface absolute top-0.5 left-0.5 size-5 rounded-full shadow transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${checked ? 'translate-x-5' : ''}`}
        />
      </span>
    </button>
  )
}
