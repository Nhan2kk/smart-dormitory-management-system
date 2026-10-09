import { useTranslation } from 'react-i18next'
import { SearchField, SearchSelect, SearchToolbar } from '../../../common/components'
import type { ActiveFilterChip } from '../../../common/components'
import type { StudentFilters as Filters } from '../../../common/types'
import { RESIDENCY_STATUSES } from '../constants'

type AdvancedFilters = Omit<Filters, 'keyword'>

const emptyAdvanced: AdvancedFilters = {
  faculty: '',
  course: '',
  room: '',
  residencyStatus: 'all',
}

const inputClass =
  'border-app-border bg-surface text-app w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-primary/30'

export function StudentFilters({
  filters,
  onChange,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
}) {
  const { t } = useTranslation()
  const { keyword, ...advanced } = filters

  const chips: ActiveFilterChip<AdvancedFilters>[] = [
    ...(['faculty', 'course', 'room'] as const)
      .filter((field) => advanced[field])
      .map((field) => ({
        key: field,
        label: `${t(`students.fields.${field}`)}: ${advanced[field]}`,
      })),
    ...(advanced.residencyStatus !== 'all'
      ? [
          {
            key: 'residencyStatus' as const,
            label: t(`students.residencyStatus.${advanced.residencyStatus}`),
          },
        ]
      : []),
  ]

  return (
    <SearchToolbar<AdvancedFilters>
      className="border-app-border border-b p-2 md:p-3"
      keyword={keyword}
      onSearch={(value) => onChange({ ...filters, keyword: value })}
      placeholder={t('students.searchPlaceholder')}
      filters={advanced}
      defaultFilters={emptyAdvanced}
      onApply={(next) =>
        onChange({
          keyword,
          ...next,
          faculty: next.faculty.trim(),
          course: next.course.trim(),
          room: next.room.trim(),
        })
      }
      activeChips={chips}
      renderFields={(draft, setField) => (
        <>
          {(['faculty', 'course', 'room'] as const).map((field) => (
            <SearchField key={field} label={t(`students.fields.${field}`)}>
              <input
                className={inputClass}
                value={draft[field]}
                onChange={(event) => setField(field, event.target.value)}
              />
            </SearchField>
          ))}
          <SearchSelect
            label={t('students.fields.residencyStatus')}
            value={draft.residencyStatus}
            onChange={(value) => setField('residencyStatus', value as Filters['residencyStatus'])}
            options={[
              { value: 'all', label: t('students.filterControls.allResidencyStatuses') },
              ...RESIDENCY_STATUSES.map((value) => ({
                value,
                label: t(`students.residencyStatus.${value}`),
              })),
            ]}
          />
        </>
      )}
    />
  )
}
