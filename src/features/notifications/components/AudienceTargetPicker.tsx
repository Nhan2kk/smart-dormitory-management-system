import { Loader2, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { NotificationAudienceType } from '../../../common/types'
import { buildingApi } from '../../buildings/api/building.api'
import { floorApi } from '../../floors/api/floor.api'
import { roomApi } from '../../rooms/api/room.api'
import { studentApi } from '../../students/api/student.api'

type TargetOption = { id: string; label: string; detail?: string }

type AudienceTargetPickerProps = {
  audienceType: Exclude<NotificationAudienceType, 'ALL_STUDENTS' | 'ALL_STAFF'>
  selectedIds: string[]
  onChange: (ids: string[]) => void
}

async function loadOptions(
  audienceType: AudienceTargetPickerProps['audienceType'],
  keyword: string,
): Promise<TargetOption[]> {
  if (audienceType === 'BUILDINGS') {
    const response = await buildingApi.getAll({ page: 0, size: 100, keyword })
    return response.content.map((item) => ({ id: item.id, label: item.name }))
  }
  if (audienceType === 'FLOORS') {
    const response = await floorApi.getAll({ page: 0, size: 100, keyword })
    return response.content.map((item) => ({
      id: item.id,
      label: item.name,
      detail: item.buildingName,
    }))
  }
  if (audienceType === 'ROOMS') {
    const response = await roomApi.getAll({ page: 0, size: 100, keyword })
    return response.content.map((item) => ({
      id: item.id,
      label: item.code,
      detail: `${item.buildingName} · ${item.floorName}`,
    }))
  }
  const response = await studentApi.getAll({
    page: 0,
    size: 50,
    keyword,
    faculty: '',
    course: '',
    room: '',
    residencyStatus: 'all',
  })
  return response.content.map((item) => ({
    id: item.id,
    label: item.fullName,
    detail: [item.studentCode, item.roomNumber].filter(Boolean).join(' · '),
  }))
}

export function AudienceTargetPicker({
  audienceType,
  selectedIds,
  onChange,
}: AudienceTargetPickerProps) {
  const { t } = useTranslation()
  const [keyword, setKeyword] = useState('')
  const [options, setOptions] = useState<TargetOption[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      setLoading(true)
      void loadOptions(audienceType, keyword.trim())
        .then((result) => {
          if (!active) return
          setOptions(result)
          setError(null)
        })
        .catch((caught) => {
          if (!active) return
          setError(
            caught instanceof Error
              ? caught.message
              : t('adminNotifications.compose.targetLoadError'),
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [audienceType, keyword, t])

  const toggle = (id: string) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((selectedId) => selectedId !== id)
        : [...selectedIds, id],
    )
  }

  return (
    <div>
      <label className="focus-group border-app-border bg-surface-muted flex items-center rounded-lg border px-3">
        <Search className="text-app-muted shrink-0" size={15} />
        <input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder={t('adminNotifications.compose.searchTargets')}
          className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
        />
        {loading && <Loader2 className="text-primary animate-spin" size={15} />}
      </label>
      <div className="border-app-border app-scrollbar mt-2 max-h-48 overflow-y-auto rounded-lg border">
        {error ? (
          <p className="text-danger p-3">{error}</p>
        ) : !loading && options.length === 0 ? (
          <p className="text-app-muted p-3 text-center">
            {t('adminNotifications.compose.noTargets')}
          </p>
        ) : (
          options.map((option) => (
            <label
              key={option.id}
              className="border-app-border interactive-muted flex cursor-pointer items-center gap-3 border-b px-3 py-2.5 last:border-b-0"
            >
              <input
                type="checkbox"
                checked={selectedIds.includes(option.id)}
                onChange={() => toggle(option.id)}
                className="accent-primary"
              />
              <span className="min-w-0">
                <strong className="text-app block truncate font-medium">{option.label}</strong>
                {option.detail && (
                  <span className="text-app-muted block truncate text-[12px]">{option.detail}</span>
                )}
              </span>
            </label>
          ))
        )}
      </div>
      <p className="text-app-muted mt-1">
        {t('adminNotifications.compose.selectedTargets', { count: selectedIds.length })}
      </p>
    </div>
  )
}
