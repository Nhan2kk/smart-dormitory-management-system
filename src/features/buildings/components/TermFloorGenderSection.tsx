import { CalendarClock, Loader2, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Dropdown, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import {
  buildingApi,
  type TermFloorGenders,
  type TermFloorGenderValue,
  type TermGenderStayTerm,
} from '../api/building.api'

const GENDER_BADGE: Record<string, string> = {
  male: 'bg-secondary/10 text-secondary ring-1 ring-secondary/30',
  female: 'bg-danger/10 text-danger ring-1 ring-danger/30',
  none: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
}

const OPTIONS: TermFloorGenderValue[] = ['default', 'none', 'male', 'female']

function formatDate(value: string) {
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

/**
 * Phân khu nam/nữ cho một kỳ lưu trú sắp tới: đặt được khi tầng vẫn còn người ở kỳ hiện tại. Đăng ký vào đợt của
 * kỳ đó kiểm tra theo giới tính này; khi kỳ bắt đầu, server chép sang giới tính hiện tại của tầng.
 */
export function TermFloorGenderSection({ buildingId }: { buildingId: string }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [terms, setTerms] = useState<TermGenderStayTerm[] | null>(null)
  const [termId, setTermId] = useState<string>('')
  const [data, setData] = useState<TermFloorGenders | null>(null)
  const [draft, setDraft] = useState<Record<string, TermFloorGenderValue>>({})
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    buildingApi
      .getTermGenderStayTerms()
      .then((list) => {
        if (cancelled) return
        setTerms(list)
        setTermId((current) => current || list[0]?.id || '')
      })
      .catch(() => {
        if (!cancelled) setTerms([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!termId) return
    let cancelled = false
    buildingApi
      .getTermFloorGenders(termId, buildingId)
      .then((res) => {
        if (cancelled) return
        setData(res)
        setDraft(initialDraft(res))
        setIsEditing(false)
      })
      .catch((e: unknown) => {
        if (!cancelled) notify((e as Error).message, 'error')
      })
    return () => {
      cancelled = true
    }
  }, [buildingId, notify, termId])

  const changed = data
    ? data.floors.filter((floor) => draft[floor.floorId] !== (floor.termGender ?? 'default'))
    : []

  const save = async () => {
    if (!data || changed.length === 0) {
      setIsEditing(false)
      return
    }
    setIsSaving(true)
    try {
      const res = await buildingApi.updateTermFloorGenders(
        data.stayTermId,
        buildingId,
        changed.map((floor) => ({ floorId: floor.floorId, gender: draft[floor.floorId] })),
      )
      setData(res)
      setDraft(initialDraft(res))
      setIsEditing(false)
      notify(t('facilities.buildings.termGender.saved', { term: res.stayTermName }), 'success')
    } catch (e: unknown) {
      notify((e as Error).message, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const optionLabel = (value: TermFloorGenderValue) =>
    t(`facilities.buildings.termGender.option.${value}`)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2 px-1">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-app">
            <CalendarClock size={14} />
            {t('facilities.buildings.termGender.title')}
          </h3>
          <p className="text-[12px] text-app-muted">{t('facilities.buildings.termGender.hint')}</p>
        </div>
        {data && !data.started && data.floors.length > 0 && (
          <PermissionGate permission={PERMISSIONS.BUILDING_MANAGE}>
            <button
              type="button"
              onClick={() => {
                if (isEditing) setDraft(initialDraft(data))
                setIsEditing(!isEditing)
              }}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition ${isEditing ? 'bg-primary/10 text-primary' : 'text-app-muted hover:bg-surface-muted'}`}
              title={t('facilities.buildings.detailPanel.editInfo')}
            >
              <Pencil size={13} />
            </button>
          </PermissionGate>
        )}
      </div>

      {terms === null ? (
        <p className="px-1 text-[13px] text-app-muted">{t('facilities.buildings.loading')}</p>
      ) : terms.length === 0 ? (
        <p className="rounded-xl border border-app-border px-4 py-3 text-[13px] text-app-muted">
          {t('facilities.buildings.termGender.noTerms')}
        </p>
      ) : (
        <>
          <div className="flex items-center gap-3 px-1">
            <span className="w-24 shrink-0 text-[13px] text-app-muted">
              {t('facilities.buildings.termGender.term')}
            </span>
            <div className="flex-1">
              <Dropdown
                value={termId}
                onChange={setTermId}
                options={terms.map((term) => ({
                  value: term.id,
                  label: `${term.name} (${formatDate(term.startDate)} – ${formatDate(term.endDate)})`,
                }))}
              />
            </div>
          </div>

          {data?.started && (
            <p className="px-1 text-[12px] text-warning">
              {t('facilities.buildings.termGender.started')}
            </p>
          )}

          {isEditing && (
            <div className="flex items-center gap-3 px-1">
              <span className="w-24 shrink-0 text-[13px] text-app-muted">
                {t('facilities.buildings.termGender.applyAll')}
              </span>
              <div className="flex-1">
                <Dropdown
                  value=""
                  placeholder={t('facilities.buildings.termGender.applyAll')}
                  onChange={(value) =>
                    setDraft(
                      Object.fromEntries(
                        (data?.floors ?? []).map((floor) => [
                          floor.floorId,
                          value as TermFloorGenderValue,
                        ]),
                      ),
                    )
                  }
                  options={OPTIONS.map((value) => ({ value, label: optionLabel(value) }))}
                />
              </div>
            </div>
          )}

          {data && data.floors.length === 0 ? (
            <p className="rounded-xl border border-app-border px-4 py-3 text-[13px] text-app-muted">
              {t('facilities.buildings.noFloors')}
            </p>
          ) : (
            data && (
              <div className="flex flex-col divide-y divide-app-border rounded-xl border border-app-border">
                {data.floors.map((floor) => {
                  const value = draft[floor.floorId] ?? 'default'
                  const effective = value === 'default' ? (floor.defaultGender ?? 'none') : value
                  const dirty = value !== (floor.termGender ?? 'default')
                  return (
                    <div
                      key={floor.floorId}
                      className="flex min-h-[44px] items-center justify-between gap-3 px-4 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-app">
                          {floor.floorName}
                          {dirty && <span className="ml-1 text-[12px] text-warning">•</span>}
                        </p>
                        <p className="text-[12px] text-app-muted">
                          {t('facilities.buildings.termGender.currentLabel')}:{' '}
                          {t(`facilities.floors.gender.${floor.defaultGender ?? 'none'}`)}
                          {floor.registrations > 0 &&
                            ` · ${t('facilities.buildings.termGender.registrations', { count: floor.registrations })}`}
                        </p>
                      </div>
                      {isEditing ? (
                        <div className="w-40 shrink-0">
                          <Dropdown
                            value={value}
                            onChange={(v) =>
                              setDraft((current) => ({
                                ...current,
                                [floor.floorId]: v as TermFloorGenderValue,
                              }))
                            }
                            options={OPTIONS.map((option) => ({
                              value: option,
                              label: optionLabel(option),
                            }))}
                          />
                        </div>
                      ) : (
                        <span
                          className={`status-badge shrink-0 text-[12px] ${GENDER_BADGE[effective]}`}
                        >
                          {t(`facilities.floors.gender.${effective}`)}
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          )}

          {isEditing && (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  if (data) setDraft(initialDraft(data))
                  setIsEditing(false)
                }}
                className="flex-1 rounded-lg border border-app-border py-2 text-[13px] font-semibold text-app transition hover:bg-surface-muted disabled:opacity-50"
              >
                {t('facilities.buildings.detailPanel.cancel')}
              </button>
              <button
                type="button"
                disabled={isSaving || changed.length === 0}
                onClick={save}
                className="flex flex-[1.5] items-center justify-center gap-2 rounded-lg bg-primary py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary disabled:opacity-50"
              >
                {isSaving && <Loader2 size={14} className="animate-spin" />}
                {t('facilities.buildings.detailPanel.save')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function initialDraft(data: TermFloorGenders): Record<string, TermFloorGenderValue> {
  return Object.fromEntries(
    data.floors.map((floor) => [floor.floorId, floor.termGender ?? 'default']),
  )
}
