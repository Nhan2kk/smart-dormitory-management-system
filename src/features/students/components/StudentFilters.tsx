import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { StudentFilters as Filters } from '../../../common/types'

const emptyFilters: Filters = {
  keyword: '',
  faculty: '',
  course: '',
  room: '',
  residencyStatus: 'all',
}

export function StudentFilters({
  filters,
  onChange,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState(filters.keyword)
  const [draft, setDraft] = useState<Filters>(filters)
  const facultyRef = useRef<HTMLInputElement>(null)
  const activeCount =
    [filters.faculty, filters.course, filters.room].filter(Boolean).length +
    Number(filters.residencyStatus !== 'all')

  useEffect(() => {
    if (!open) return
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    facultyRef.current?.focus()
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('keydown', closeOnEscape)
      previousFocus?.focus()
    }
  }, [open])

  const apply = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onChange({
      ...draft,
      keyword: keyword.trim(),
      faculty: draft.faculty.trim(),
      course: draft.course.trim(),
      room: draft.room.trim(),
    })
    setOpen(false)
  }

  return (
    <>
      <div className="border-app-border flex flex-wrap items-center gap-2 border-b p-2 md:p-3">
        <form
          className="flex w-full min-w-0 items-center gap-2 md:w-auto"
          onSubmit={(event) => {
            event.preventDefault()
            onChange({ ...filters, keyword: keyword.trim() })
          }}
        >
          <div className="border-app-border bg-surface focus-within:ring-primary/30 flex min-w-0 flex-1 items-center gap-2 rounded-lg border px-2 focus-within:ring-2 md:w-[250px] md:flex-none md:px-3">
            <Search className="text-app-muted shrink-0" size={17} />
            <input
              className="text-app min-w-0 flex-1 bg-transparent py-2 outline-none"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={t('students.searchPlaceholder')}
              aria-label={t('students.searchPlaceholder')}
            />
          </div>
          <button type="submit" className="bg-primary text-on-primary rounded-lg px-3 py-2">
            {t('students.applySearch')}
          </button>
        </form>
        <button
          type="button"
          className="border-app-border bg-surface text-app hover:bg-surface-muted flex items-center justify-center gap-2 rounded-lg border px-3 py-2"
          onClick={() => {
            setDraft({ ...filters })
            setOpen(true)
          }}
        >
          <SlidersHorizontal size={17} />
          <span className="md:hidden">{t('students.advancedSearchShort')}</span>
          <span className="hidden md:inline">{t('students.advancedSearch')}</span>
          {activeCount > 0 && (
            <span className="bg-primary/10 text-primary rounded-full px-1.5 text-xs font-semibold">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-search-title"
            className="border-app-border bg-surface text-app flex max-h-[90dvh] w-full max-w-xl flex-col rounded-xl border shadow-xl"
          >
            <div className="border-app-border flex items-center justify-between border-b px-4 py-3">
              <h2 id="student-search-title" className="text-base font-semibold">
                {t('students.advancedSearch')}
              </h2>
              <button
                type="button"
                className="hover:bg-surface-muted rounded p-1"
                aria-label={t('common.close')}
                onClick={() => setOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={apply} className="flex min-h-0 flex-col">
              <div className="grid gap-3 overflow-y-auto p-4 sm:grid-cols-2">
                {(['faculty', 'course', 'room'] as const).map((field) => (
                  <label key={field} className="text-app-muted grid gap-1">
                    {t(`students.fields.${field}`)}
                    <input
                      ref={field === 'faculty' ? facultyRef : undefined}
                      className="border-app-border bg-surface text-app w-full rounded-lg border px-3 py-2"
                      value={draft[field]}
                      onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
                    />
                  </label>
                ))}
                <label className="text-app-muted grid gap-1">
                  {t('students.fields.residencyStatus')}
                  <select
                    className="border-app-border bg-surface text-app w-full rounded-lg border px-3 py-2"
                    value={draft.residencyStatus}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        residencyStatus: event.target.value as Filters['residencyStatus'],
                      })
                    }
                  >
                    <option value="all">{t('students.filterControls.allResidencyStatuses')}</option>
                    <option value="resident">{t('students.residencyStatus.resident')}</option>
                    <option value="checked_out">{t('students.residencyStatus.checked_out')}</option>
                    <option value="pending">{t('students.residencyStatus.pending')}</option>
                  </select>
                </label>
              </div>
              <div className="border-app-border flex flex-wrap justify-end gap-2 border-t p-4">
                <button
                  type="button"
                  className="border-app-border text-app rounded-lg border px-3 py-2"
                  onClick={() => setDraft({ ...emptyFilters, keyword })}
                >
                  {t('students.resetSearch')}
                </button>
                <button
                  type="button"
                  className="border-app-border text-app rounded-lg border px-3 py-2"
                  onClick={() => setOpen(false)}
                >
                  {t('common.cancel')}
                </button>
                <button type="submit" className="bg-primary text-on-primary rounded-lg px-4 py-2">
                  {t('students.applySearch')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
