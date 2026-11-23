import { useTranslation } from 'react-i18next'
import {
  SearchField,
  SearchSelect,
  SearchToolbar,
  type ActiveFilterChip,
} from '../../../common/components'
import type { LogFilters, LogTab } from '../../../common/types'
import { DEFAULT_LOG_FILTERS, EVENT_TYPES, LOG_LEVELS } from '../utils/observability'

const inputClass =
  'border-app-border bg-surface text-app min-w-0 h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 outline-none focus:ring-2 focus:ring-primary/20'

export function ObservabilityFilters({
  tab,
  filters,
  onApply,
}: {
  tab: LogTab
  filters: LogFilters
  onApply: (value: LogFilters) => void
}) {
  const { t } = useTranslation()
  const keys: (keyof LogFilters)[] = [
    'hours',
    ...(tab === 'rate-limit'
      ? (['eventType', 'apiKey'] as const)
      : (['level', 'instance'] as const)),
  ]
  const chips: ActiveFilterChip<LogFilters>[] = keys
    .filter((key) => filters[key] !== DEFAULT_LOG_FILTERS[key])
    .map((key) => ({
      key,
      label:
        key === 'hours'
          ? t('observability.lastHours', { count: filters.hours })
          : key === 'eventType'
            ? t(`observability.eventTypes.${filters.eventType}`)
            : key === 'level'
              ? t(`observability.levels.${filters.level}`)
              : filters[key],
    }))
  const activeFilters =
    tab === 'rate-limit'
      ? { ...filters, level: '', instance: '' }
      : { ...filters, apiKey: '', eventType: '' }
  return (
    <SearchToolbar
      keyword={filters.keyword}
      onSearch={(keyword) => onApply({ ...activeFilters, keyword: keyword.slice(0, 100) })}
      placeholder={t(
        tab === 'rate-limit' ? 'observability.searchEvents' : 'observability.searchRedis',
      )}
      filters={activeFilters}
      defaultFilters={DEFAULT_LOG_FILTERS}
      onApply={onApply}
      activeChips={chips}
      renderFields={(draft, setField) => (
        <>
          <SearchSelect
            label={t('observability.timeRange')}
            value={String(draft.hours)}
            onChange={(value) => setField('hours', Number(value))}
            options={[1, 6, 24, 168].map((hours) => ({
              value: String(hours),
              label:
                hours === 168
                  ? t('observability.lastDays', { count: 7 })
                  : t('observability.lastHours', { count: hours }),
            }))}
          />
          {tab === 'rate-limit' ? (
            <>
              <SearchSelect
                label={t('observability.event')}
                value={draft.eventType}
                onChange={(value) => setField('eventType', value)}
                options={[
                  { value: '', label: t('observability.allEvents') },
                  ...EVENT_TYPES.map((value) => ({
                    value,
                    label: t(`observability.eventTypes.${value}`),
                  })),
                ]}
              />
              <SearchField label={t('observability.apiKey')}>
                <input
                  aria-label={t('observability.apiKey')}
                  className={inputClass}
                  maxLength={120}
                  value={draft.apiKey}
                  onChange={(event) => setField('apiKey', event.target.value)}
                  placeholder={t('observability.apiExample')}
                />
              </SearchField>
            </>
          ) : (
            <>
              <SearchSelect
                label={t('observability.level')}
                value={draft.level}
                onChange={(value) => setField('level', value)}
                options={[
                  { value: '', label: t('observability.allLevels') },
                  ...LOG_LEVELS.map((value) => ({
                    value,
                    label: t(`observability.levels.${value}`),
                  })),
                ]}
              />
              <SearchField label={t('observability.instance')}>
                <input
                  aria-label={t('observability.instance')}
                  className={inputClass}
                  maxLength={100}
                  value={draft.instance}
                  onChange={(event) => setField('instance', event.target.value)}
                  placeholder={t('observability.instanceExample')}
                />
              </SearchField>
            </>
          )}
        </>
      )}
    />
  )
}
