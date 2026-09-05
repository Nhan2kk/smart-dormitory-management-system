import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { PaginationProps } from '../../types'

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 200, 500] as const

function getVisiblePages(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1)
  if (currentPage <= 3) return [1, 2, 3, 'ellipsis', totalPages]
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 2, totalPages - 1, totalPages]
  }
  return [1, 'ellipsis', currentPage, 'ellipsis', totalPages]
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
}: PaginationProps) {
  const { t } = useTranslation()
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const end = Math.min(safePage * pageSize, totalItems)
  const pages = getVisiblePages(safePage, totalPages)
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <nav className="flex items-center gap-1" aria-label={t('common.pagination')}>
          <button
            type="button"
            disabled={safePage === 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label={t('common.previousPage')}
            className="border-app-border text-app-muted interactive-muted grid h-7 w-7 place-items-center rounded-md border disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={14} />
          </button>
          {pages.map((item, index) =>
            item === 'ellipsis' ? (
              <span
                key={`ellipsis-${index}`}
                className="text-app-muted grid h-7 min-w-5 place-items-center"
              >
                …
              </span>
            ) : (
              <button
                type="button"
                key={item}
                onClick={() => onPageChange(item)}
                aria-current={safePage === item ? 'page' : undefined}
                className={`grid h-7 min-w-7 place-items-center rounded-md border px-1.5 text-[13px] font-normal ${safePage === item ? 'border-primary bg-primary text-on-primary' : 'border-app-border text-app-muted interactive-muted'}`}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            disabled={safePage === totalPages}
            onClick={() => onPageChange(safePage + 1)}
            aria-label={t('common.nextPage')}
            className="border-app-border text-app-muted interactive-muted grid h-7 w-7 place-items-center rounded-md border disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={14} />
          </button>
        </nav>
        <div className="relative h-7 min-w-14">
          <select
            value={pageSize}
            onChange={(event) => {
              onPageSizeChange(Number(event.target.value))
              onPageChange(1)
            }}
            aria-label={t('common.itemsPerPage')}
            className="focus-token border-app-border bg-surface-muted text-app h-full w-full appearance-none rounded-lg border py-0 pr-7 pl-2 text-[13px] outline-none"
          >
            {pageSizeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <ChevronDown
            size={13}
            aria-hidden="true"
            className="text-app-muted pointer-events-none absolute top-1/2 right-2 -translate-y-1/2"
          />
        </div>
      </div>
      <p className="text-app-muted text-[13px]">
        {t('common.paginationStatus', { start, end, total: totalItems })}
      </p>
    </div>
  )
}
