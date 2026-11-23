import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { InlineSearchFieldContext } from './inline-search-field-context'

export type ActiveFilterChip<F> = {
  key: keyof F & string
  label: ReactNode
}

type SearchToolbarProps<F> = {
  /** Từ khóa đang áp dụng. Bỏ trống `onSearch` nếu màn không có ô từ khóa. */
  keyword?: string
  onSearch?: (keyword: string) => void
  placeholder?: string
  /** Bộ lọc nâng cao đang áp dụng và giá trị mặc định (dùng cho "Đặt lại" và bỏ chip). */
  filters: F
  defaultFilters: F
  onApply: (filters: F) => void
  /** Form trong hộp thoại nâng cao, chỉnh trên bản nháp. Bỏ trống để ẩn nút "Tìm kiếm nâng cao". */
  renderFields?: (draft: F, setField: <K extends keyof F>(key: K, value: F[K]) => void) => ReactNode
  /** Các bộ lọc đang bật (khác mặc định): hiện số lượng trên nút "Tìm kiếm nâng cao". */
  activeChips: ActiveFilterChip<F>[]
  /** Không còn dùng: thanh tìm kiếm không hiện dãy "Đang lọc". Giữ để không phải sửa nơi gọi. */
  hideActiveChips?: boolean
  /**
   * Đặt các field ngay trên thanh, giữa ô từ khóa và nút "Tìm kiếm" (dùng khi chỉ có 1–3 field), đổi
   * field là lọc ngay. Không có nút "Tìm kiếm nâng cao".
   */
  inline?: boolean
  /** Nội dung luôn hiển thị cạnh ô tìm kiếm (ví dụ bộ chọn kỳ báo cáo). */
  leading?: ReactNode
  /** Nút bên phải (xuất file, thêm mới...). */
  actions?: ReactNode
  advancedTitle?: string
  className?: string
  /** Stretch the keyword field across its available container. */
  fullWidth?: boolean
  /** Icon actions for narrow workspaces such as the support inbox. */
  compact?: boolean
}

/**
 * Thanh tìm kiếm chuẩn: ô từ khóa + nút "Tìm kiếm", các bộ lọc còn lại nằm ngay trên thanh (`inline`)
 * hoặc trong hộp thoại "Tìm kiếm nâng cao".
 */
export function SearchToolbar<F>({
  keyword = '',
  onSearch,
  placeholder,
  filters,
  defaultFilters,
  onApply,
  renderFields,
  activeChips,
  inline = false,
  leading,
  actions,
  advancedTitle,
  className = '',
  fullWidth = false,
  compact = false,
}: SearchToolbarProps<F>) {
  const { t } = useTranslation()
  const [text, setText] = useState(keyword)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<F>(filters)

  // Đồng bộ khi từ khóa bị đổi từ bên ngoài (đặt lại bộ lọc, đổi tab...).
  const [syncedKeyword, setSyncedKeyword] = useState(keyword)
  if (syncedKeyword !== keyword) {
    setSyncedKeyword(keyword)
    setText(keyword)
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSearch?.(text.trim())
  }
  const openAdvanced = () => {
    setDraft(filters)
    setOpen(true)
  }
  const title = advancedTitle ?? t('searchToolbar.advanced')
  // Field nằm trên thanh: đổi giá trị là áp dụng ngay, không qua bản nháp.
  const inlineFields =
    inline && renderFields ? (
      <InlineSearchFieldContext.Provider value={true}>
        {renderFields(filters, (key, value) => onApply({ ...filters, [key]: value }))}
      </InlineSearchFieldContext.Provider>
    ) : null

  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        {onSearch && (
          <form
            onSubmit={submit}
            className={`flex min-w-0 flex-wrap items-center gap-2 sm:flex-nowrap ${compact ? 'flex-1' : `w-full ${fullWidth ? 'sm:flex-1' : 'sm:w-auto'}`}`}
          >
            <div
              className={`border-app-border bg-surface focus-within:ring-primary/30 flex h-[var(--control-height)] min-w-0 flex-1 items-center gap-2 rounded-[var(--control-radius)] border px-3 focus-within:ring-2 ${fullWidth || compact ? '' : 'sm:w-[300px] sm:flex-none'}`}
            >
              <Search className="text-app-muted shrink-0" size={16} />
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className="text-app h-full min-w-0 flex-1 bg-transparent outline-none"
              />
              {text && (
                <button
                  type="button"
                  aria-label={t('searchToolbar.clearKeyword')}
                  onClick={() => {
                    setText('')
                    onSearch('')
                  }}
                  className="text-app-muted hover:text-app shrink-0 rounded p-0.5"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            {inlineFields}
            <button
              type="submit"
              aria-label={compact ? t('searchToolbar.search') : undefined}
              title={compact ? t('searchToolbar.search') : undefined}
              className={`btn-sidebar h-[var(--control-height)] shrink-0 rounded-[var(--control-radius)] font-medium transition ${compact ? 'px-2.5' : 'px-4'}`}
            >
              {compact ? <Search size={17} /> : t('searchToolbar.search')}
            </button>
          </form>
        )}
        {!onSearch && inlineFields}
        {leading}
        {renderFields && !inline && (
          <button
            type="button"
            onClick={openAdvanced}
            aria-label={compact ? title : undefined}
            title={compact ? title : undefined}
            className={`border-app-border bg-surface text-app hover:bg-surface-muted flex h-[var(--control-height)] shrink-0 items-center gap-2 rounded-[var(--control-radius)] border font-medium ${compact ? 'px-2.5' : 'px-3'}`}
          >
            <SlidersHorizontal size={16} />
            {!compact && (
              <>
                <span className="sm:hidden">{t('searchToolbar.advancedShort')}</span>
                <span className="hidden sm:inline">{title}</span>
              </>
            )}
            {activeChips.length > 0 && (
              <span className="bg-primary/10 text-primary rounded-full px-1.5 text-[13px] font-semibold">
                {activeChips.length}
              </span>
            )}
          </button>
        )}
        {actions && <div className="ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {open && renderFields && !inline && (
        <AdvancedSearchDialog
          title={title}
          onClose={() => setOpen(false)}
          onReset={() => setDraft(defaultFilters)}
          onApply={() => {
            onApply(draft)
            setOpen(false)
          }}
        >
          {renderFields(draft, (key, value) =>
            setDraft((previous) => ({ ...previous, [key]: value })),
          )}
        </AdvancedSearchDialog>
      )}
    </div>
  )
}

function AdvancedSearchDialog({
  title,
  children,
  onClose,
  onReset,
  onApply,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  onReset: () => void
  onApply: () => void
}) {
  const { t } = useTranslation()
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    bodyRef.current?.querySelector<HTMLElement>('input, select, textarea, button')?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      // Lớp nổi (dropdown) trong hộp thoại tự đóng trước bằng Esc của nó.
      if (event.key === 'Escape' && !event.defaultPrevented) onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      previousFocus?.focus()
    }
  }, [onClose])

  return (
    <div
      className="mobile-overlay fixed inset-0 z-[80] flex items-center justify-center p-3"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="border-app-border bg-surface text-app flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-xl border shadow-xl"
      >
        <div className="border-app-border flex items-center justify-between border-b px-4 py-3">
          <h2 className="text-[18px] font-semibold">{title}</h2>
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={onClose}
            className="hover:bg-surface-muted rounded p-1"
          >
            <X size={18} />
          </button>
        </div>
        <form
          className="flex min-h-0 flex-col"
          onSubmit={(event) => {
            event.preventDefault()
            onApply()
          }}
        >
          <div ref={bodyRef} className="grid gap-3 overflow-y-auto p-4 sm:grid-cols-2">
            {children}
          </div>
          <div className="border-app-border flex justify-between gap-2 border-t px-4 py-3">
            <button
              type="button"
              onClick={onReset}
              className="text-app-muted hover:text-app rounded-lg px-3 py-2 font-medium"
            >
              {t('searchToolbar.reset')}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="border-app-border hover:bg-surface-muted rounded-lg border px-4 py-2 font-medium"
              >
                {t('searchToolbar.cancel')}
              </button>
              <button
                type="submit"
                className="btn-sidebar rounded-lg px-4 py-2 font-medium transition"
              >
                {t('searchToolbar.apply')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
