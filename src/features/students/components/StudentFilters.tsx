import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ROOM_OPTIONS, STUDENT_STATUS_LABELS } from '../constants'
import type { StudentFilters as Filters } from '../../../common/types'

export function StudentFilters({
  filters,
  onChange,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
}) {
  const { t } = useTranslation()
  const fieldClass =
    'bg-surface text-app border-app-border focus-token rounded-lg border px-3 py-2 text-sm'
  return (
    <div className="border-app-border grid gap-3 border-b p-5 md:grid-cols-[1fr_190px_150px]">
      <div className="focus-group bg-surface border-app-border flex items-center rounded-lg border px-3">
        <Search className="text-app-muted shrink-0" size={17} />
        <input
          className="text-app w-full border-0 bg-transparent px-2 py-2 text-sm outline-none"
          value={filters.keyword}
          onChange={(event) => onChange({ ...filters, keyword: event.target.value })}
          placeholder={t('students.searchPlaceholder')}
        />
      </div>
      <select
        className={fieldClass}
        value={filters.status}
        onChange={(event) =>
          onChange({ ...filters, status: event.target.value as Filters['status'] })
        }
      >
        <option value="all">{t('students.allStatuses')}</option>
        {Object.entries(STUDENT_STATUS_LABELS).map(([value, key]) => (
          <option key={value} value={value}>
            {t(key)}
          </option>
        ))}
      </select>
      <select
        className={fieldClass}
        value={filters.room}
        onChange={(event) => onChange({ ...filters, room: event.target.value })}
      >
        <option value="">{t('students.allRooms')}</option>
        {ROOM_OPTIONS.map((room) => (
          <option key={room}>{room}</option>
        ))}
      </select>
    </div>
  )
}
