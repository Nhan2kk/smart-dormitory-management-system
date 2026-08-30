import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { PaginationProps } from '../../types'

export function Pagination({ currentPage, totalItems, pageSize, onPageChange }: PaginationProps) {
  const { t } = useTranslation()
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1
  const end = Math.min(safePage * pageSize, totalItems)
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1)
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-app-muted text-[13px]">
        {t('common.paginationSummary', { start, end, total: totalItems })}
      </p>
      <nav className="flex items-center gap-1" aria-label={t('common.pagination')}>
        <button
          type="button"
          disabled={safePage === 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label={t('common.previousPage')}
          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={16} />
        </button>
        {pages.map((page) => (
          <button
            type="button"
            key={page}
            onClick={() => onPageChange(page)}
            aria-current={safePage === page ? 'page' : undefined}
            className={`grid h-8 min-w-8 place-items-center rounded-lg px-2 text-[13px] font-bold ${safePage === page ? 'bg-primary text-on-primary' : 'text-app-muted interactive-muted'}`}
          >
            {page}
          </button>
        ))}
        <button
          type="button"
          disabled={safePage === totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label={t('common.nextPage')}
          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={16} />
        </button>
      </nav>
    </div>
  )
}
