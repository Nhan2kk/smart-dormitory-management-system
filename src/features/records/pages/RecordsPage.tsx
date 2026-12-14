import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { ArrowRight, Building2, CalendarDays, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  Dropdown,
  PageSkeleton,
  SkeletonPageHeader,
  SkeletonTablePanel,
  RefreshButton,
  StayTermDropdown,
} from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  DataTableSort,
  ResidencyRecordResponse,
  ResidencyRecordType,
} from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { RecordsTable } from '../components'
import { useResidencyRecordsAdmin } from '../hooks/useResidencyRecordsAdmin'
import { formatDate as formatDay, formatDateTime } from '../../../common/utils/date'
import { currentSchoolYear, schoolYearOptions } from '../utils/school-year'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useStayTermFilter } from '../../../common/hooks/useStayTermFilter'

const TYPE_CLASS: Record<ResidencyRecordType, string> = {
  new: 'soft-primary',
  room_transfer: 'soft-warning',
  checkout: 'soft-danger',
}

export function RecordsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [keyword, setKeyword] = useState('')
  const [recordType, setRecordType] = useState('all')
  // Mặc định hiển thị tất cả niên khóa; chọn niên khóa cụ thể (vd "2023-2024") để lọc theo khóa nhập học của sinh viên.
  const thisSchoolYear = currentSchoolYear()
  const [schoolYear, setSchoolYear] = useState('all')
  const [stayTerm, setStayTerm] = useState('')
  const stayTerms = useStayTermFilter(setStayTerm)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [selectedId, setSelectedId] = useState('')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const debouncedKeyword = useDebounce(keyword.trim(), 350)

  const { items, totalElements, totals, isLoading, error, reload } = useResidencyRecordsAdmin(
    {
      page: page - 1,
      size: pageSize,
      keyword: debouncedKeyword || undefined,
      recordType: recordType === 'all' ? undefined : recordType,
      schoolYear: schoolYear === 'all' ? undefined : schoolYear,
      stayTermId: stayTerm || undefined,
      ...sortQuery(sort),
    },
    stayTerms.ready,
  )

  useEffect(() => {
    if (error) notify(getErrorMessage(error), 'error')
  }, [error, notify])

  // Chỉ mở popup chi tiết khi người dùng chọn một hồ sơ (bấm dòng hoặc nút xem).
  const selected = items.find((record) => record.id === selectedId) ?? null
  const closeDetails = () => setSelectedId('')

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(isLoading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden text-[13px]">
        <SkeletonPageHeader title={t('records.title')} actions={['w-28']} className="h-14" />
        <SkeletonTablePanel toolbar columns={8} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 !pb-0">
        <h1 className="text-app text-[22px] font-semibold">{t('records.title')}</h1>
        <div className="flex items-center gap-2">
          <ExportButton tableId="records.list" disabled={isLoading} />
          <RefreshButton onClick={() => void reload()} loading={isLoading} />
        </div>
      </header>

      <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        {/* Tìm kiếm và lọc trên cùng một hàng; ô từ khóa ngắn như các màn danh sách khác. */}
        <div className="border-app-border flex shrink-0 flex-wrap gap-2 border-b p-3 sm:flex-nowrap">
          <label className="focus-group border-app-border bg-surface flex w-full min-w-0 items-center h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 sm:w-[300px] sm:flex-none">
            <Search size={16} className="text-app-muted shrink-0" />
            <input
              type="text"
              placeholder={t('records.filters.search')}
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(1)
              }}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          <StayTermDropdown
            filter={stayTerms}
            value={stayTerm}
            onChange={(value) => {
              setStayTerm(value)
              setPage(1)
            }}
          />
          <Dropdown
            value={schoolYear}
            onChange={(val) => {
              setSchoolYear(val)
              setPage(1)
            }}
            className="w-full min-w-0 sm:w-56 sm:flex-none"
            options={[
              { value: 'all', label: t('records.filters.allSchoolYears') },
              ...schoolYearOptions(thisSchoolYear).map((year) => ({
                value: year,
                label: t(
                  year === thisSchoolYear
                    ? 'records.filters.currentSchoolYear'
                    : 'records.filters.schoolYear',
                  { year },
                ),
              })),
            ]}
          />
          <Dropdown
            value={recordType}
            onChange={(val) => {
              setRecordType(val)
              setPage(1)
            }}
            className="w-full min-w-0 sm:w-64 sm:flex-none"
            options={[
              { value: 'all', label: `${t('records.filters.allTypes')} (${totals.all})` },
              ...(['new', 'room_transfer', 'checkout'] as const).map((value) => ({
                value,
                label: `${t(`records.type.${value}`)} (${totals[value]})`,
              })),
            ]}
          />
        </div>

        <RecordsTable
          records={items}
          isLoading={isLoading}
          selectedId={selected?.id}
          locale={locale}
          currentPage={page}
          pageSize={pageSize}
          totalItems={totalElements}
          onSelect={(record) => setSelectedId(record.id)}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          sort={sort}
          onSortChange={(next) => {
            setSort(next)
            setPage(1)
          }}
        />
      </section>

      {selected && (
        <DetailDialog title={t('records.detail.title')} onClose={closeDetails}>
          <RecordDetails record={selected} locale={locale} onClose={closeDetails} />
        </DetailDialog>
      )}
    </div>
  )
}

function RecordDetails({
  record,
  onClose,
}: {
  record: ResidencyRecordResponse
  locale: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const formatDate = (value: string | null) => (value ? formatDateTime(new Date(value)) : '—')
  const hasPreviousLocation = record.oldBuildingName || record.oldRoomCode || record.oldBedCode
  const linkedRequestId =
    record.registrationId ?? record.roomTransferRequestId ?? record.roomCheckoutRequestId

  return (
    <div className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-2xl min-h-0 flex-col overflow-hidden rounded-xl border text-[13px] shadow-xl">
      <div className="border-app-border flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="text-app text-sm font-semibold">{t('records.detail.title')}</h2>
          <span className={`${TYPE_CLASS[record.recordType]} status-badge`}>
            {t(`records.type.${record.recordType}`)}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="text-app-muted hover:bg-surface-muted grid h-8 w-8 shrink-0 place-items-center rounded-full"
        >
          <X size={16} />
        </button>
      </div>
      <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        <div className="flex items-center justify-between gap-3">
          <strong className="text-app text-sm">{record.code}</strong>
          <span className="text-app-muted flex items-center gap-1.5">
            <CalendarDays size={14} /> {formatDate(record.effectiveDate)}
          </span>
        </div>

        <DetailSection title={t('records.detail.studentInfo')}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
            <Info label={t('records.detail.studentCode')} value={record.studentCode ?? '—'} />
            <Info label={t('records.detail.studentName')} value={record.studentName ?? '—'} />
            <Info label={t('records.detail.studentId')} value={record.studentId} />
            <Info
              label={t('records.detail.stayPeriod')}
              value={
                record.pricingPeriod
                  ? t(`records.table.periods.${record.pricingPeriod}`)
                  : record.stayStartDate
                    ? t('records.table.periods.term')
                    : '—'
              }
            />
            <Info
              label={t('records.detail.expectedEnd')}
              value={record.expectedEndDate ? formatDay(new Date(record.expectedEndDate)) : '—'}
            />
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
    </div>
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
