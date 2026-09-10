import { ArrowRight, Building2, CalendarDays, Eye, RotateCcw, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Dropdown, Pagination } from '../../../common/components'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { ResidencyRecordResponse, ResidencyRecordType } from '../../../common/types'
import { useResidencyRecordsAdmin } from '../hooks/useResidencyRecordsAdmin'

const TYPE_CLASS: Record<ResidencyRecordType, string> = {
  new: 'soft-primary',
  room_transfer: 'soft-warning',
  checkout: 'soft-danger',
}

export function RecordsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [studentId, setStudentId] = useState('')
  const [recordType, setRecordType] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selectedId, setSelectedId] = useState('')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const debouncedStudentId = useDebounce(studentId, 350)

  const { items, totalElements, totals, isLoading, error } = useResidencyRecordsAdmin({
    page: page - 1,
    size: pageSize,
    studentId: debouncedStudentId || undefined,
    recordType: recordType === 'all' ? undefined : recordType,
  })

  useEffect(() => {
    if (error) notify(getErrorMessage(error), 'error')
  }, [error, notify])

  useEffect(() => {
    if (!selectedId && items.length > 0) setSelectedId(items[0].id)
  }, [items, selectedId])

  const selected = items.find((record) => record.id === selectedId) ?? null

  const resetFilters = () => {
    setStudentId('')
    setRecordType('all')
    setPage(1)
  }

  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(value))
      : '—'

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('records.title')}</h1>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(650px,1fr)_370px]">
        <section className="border-app-border bg-surface flex min-h-0 flex-col overflow-hidden rounded-xl border">
          <div className="border-app-border shrink-0 space-y-2 border-b p-3">
            <div className="flex gap-2">
              <label className="focus-group border-app-border bg-surface-muted flex min-w-0 flex-1 items-center rounded-lg border px-3">
                <Search size={16} className="text-app-muted shrink-0" />
                <input
                  type="text"
                  placeholder={t('records.filters.search')}
                  value={studentId}
                  onChange={(e) => {
                    setStudentId(e.target.value)
                    setPage(1)
                  }}
                  className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
                />
              </label>
              <button
                type="button"
                onClick={resetFilters}
                className="border-app-border text-app-muted interactive-muted flex shrink-0 items-center gap-2 rounded-lg border px-3 font-semibold"
              >
                <RotateCcw size={15} />
                <span className="hidden sm:inline">{t('records.filters.reset')}</span>
              </button>
            </div>
            <Dropdown
              value={recordType}
              onChange={(val) => {
                setRecordType(val)
                setPage(1)
              }}
              options={[
                { value: 'all', label: `${t('records.filters.allTypes')} (${totals.all})` },
                ...(['new', 'room_transfer', 'checkout'] as const).map((value) => ({
                  value,
                  label: `${t(`records.type.${value}`)} (${totals[value]})`,
                })),
              ]}
            />
          </div>

          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[900px] border-collapse whitespace-nowrap text-left">
              <thead className="table-head text-app-muted sticky top-0 z-10">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">{t('common.sequenceNumber')}</th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.id')}</th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.student')}</th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.type')}</th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.location')}</th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.effectiveDate')}</th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr>
                    <td colSpan={7} className="text-app-muted py-12 text-center">
                      {t('common.loading', { defaultValue: 'Đang tải...' })}
                    </td>
                  </tr>
                )}
                {!isLoading &&
                  items.map((record, index) => (
                    <tr
                      key={record.id}
                      onClick={() => setSelectedId(record.id)}
                      className={`border-app-border cursor-pointer border-t transition ${selectedId === record.id ? 'bg-surface-muted' : 'hover:bg-surface-muted'}`}
                    >
                      <td data-column="index" className="text-app-muted px-3 py-2.5">
                        {(page - 1) * pageSize + index + 1}
                      </td>
                      <td className="text-app px-3 py-2.5 font-semibold">{record.code}</td>
                      <td className="text-app px-3 py-2.5">
                        {record.studentCode ?? record.studentId}
                      </td>
                      <td data-column="status" className="px-3 py-2.5">
                        <span className={`${TYPE_CLASS[record.recordType]} status-badge`}>
                          {t(`records.type.${record.recordType}`)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-app font-medium">
                          {record.roomCode ?? '—'} · {record.buildingName ?? '—'}
                        </p>
                        <p className="text-app-muted mt-0.5">{record.bedCode ?? '—'}</p>
                      </td>
                      <td className="text-app px-3 py-2.5">{formatDate(record.effectiveDate)}</td>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          title={t('common.view')}
                          aria-label={t('common.view')}
                          onClick={(event) => {
                            event.stopPropagation()
                            setSelectedId(record.id)
                          }}
                          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                {!isLoading && items.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-app-muted py-12 text-center">
                      {t('records.table.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="border-app-border shrink-0 border-t p-3">
            <Pagination
              currentPage={page}
              totalItems={totalElements}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              onPageChange={setPage}
            />
          </div>
        </section>

        <RecordDetails record={selected} locale={locale} />
      </div>
    </div>
  )
}

function RecordDetails({
  record,
  locale,
}: {
  record: ResidencyRecordResponse | null
  locale: string
}) {
  const { t } = useTranslation()
  if (!record) {
    return (
      <aside className="border-app-border bg-surface text-app-muted grid min-h-0 place-items-center rounded-xl border p-5 text-center">
        {t('records.detail.empty')}
      </aside>
    )
  }
  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(value))
      : '—'
  const hasPreviousLocation = record.oldBuildingName || record.oldRoomCode || record.oldBedCode
  const linkedRequestId =
    record.registrationId ?? record.roomTransferRequestId ?? record.roomCheckoutRequestId

  return (
    <aside className="border-app-border bg-surface flex min-h-[420px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="border-app-border flex shrink-0 items-center justify-between border-b px-4 py-3">
        <h2 className="text-app text-sm font-semibold">{t('records.detail.title')}</h2>
        <span className={`${TYPE_CLASS[record.recordType]} status-badge`}>
          {t(`records.type.${record.recordType}`)}
        </span>
      </div>
      <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <div className="flex items-center justify-between gap-3">
          <strong className="text-app text-sm">{record.code}</strong>
          <span className="text-app-muted flex items-center gap-1.5">
            <CalendarDays size={14} /> {formatDate(record.effectiveDate)}
          </span>
        </div>

        <DetailSection title={t('records.detail.studentInfo')}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Info label={t('records.detail.studentCode')} value={record.studentCode ?? '—'} />
            <Info label={t('records.detail.studentId')} value={record.studentId} />
          </dl>
        </DetailSection>

        <DetailSection title={t('records.detail.locationInfo')}>
          {hasPreviousLocation ? (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <LocationCard
                label={t('records.detail.previousLocation')}
                building={record.oldBuildingName}
                room={record.oldRoomCode}
                bed={record.oldBedCode}
              />
              <ArrowRight className="text-primary" size={18} />
              <LocationCard
                label={t('records.detail.currentLocation')}
                building={record.buildingName}
                room={record.roomCode}
                bed={record.bedCode}
              />
            </div>
          ) : (
            <LocationCard
              label={t('records.detail.currentLocation')}
              building={record.buildingName}
              room={record.roomCode}
              bed={record.bedCode}
            />
          )}
        </DetailSection>

        {record.recordType === 'checkout' && (
          <DetailSection title={t('records.detail.endedReason')}>
            <p className="border-app-border bg-surface-muted text-app rounded-lg border p-3 leading-5">
              {record.endedReason || '—'}
            </p>
          </DetailSection>
        )}

        <DetailSection title={t('records.detail.linkedRequest')}>
          <p className="text-app font-medium">{linkedRequestId ?? '—'}</p>
        </DetailSection>
      </div>
    </aside>
  )
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="text-app mb-2 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-app-muted">{label}</dt>
      <dd className="text-app truncate font-medium">{value}</dd>
    </div>
  )
}

function LocationCard({
  label,
  building,
  room,
  bed,
}: {
  label: string
  building: string | null
  room: string | null
  bed: string | null
}) {
  return (
    <div className="border-app-border bg-surface-muted min-w-0 rounded-lg border p-3">
      <p className="text-app-muted">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <Building2 className="text-primary shrink-0" size={16} />
        <strong className="text-app truncate">{room ?? '—'}</strong>
      </div>
      <p className="text-app-muted mt-1 truncate">
        {bed ?? '—'} · {building ?? '—'}
      </p>
    </div>
  )
}
