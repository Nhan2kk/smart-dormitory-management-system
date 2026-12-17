import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import { Skeleton } from '../../../common/components/Motion'
import {
  ArrowRight,
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  Copy,
  DoorOpen,
  Eye,
  FileBadge,
  FileText,
  Home,
  RefreshCw,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { createActionsColumn, DataTable } from '../../../common/components'
import type {
  DataTableColumn,
  ResidencyRecordResponse,
  ResidencyRecordType,
} from '../../../common/types'
import { RESIDENCY_CLASSES } from '../../students/constants'
import { useStudentResidencyRecord } from '../hooks/useStudentResidencyRecord'
import { ExpectedEnd, RoommatesCard } from '../components'
import { formatDateTime } from '../../../common/utils/date'

const TYPE_CLASS: Record<ResidencyRecordType, string> = {
  new: 'soft-primary',
  room_transfer: 'soft-warning',
  checkout: 'soft-danger',
}

export function StudentResidencyRecordPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const [copied, setCopied] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<ResidencyRecordResponse | null>(null)
  // Lần tải đầu đã xong; sau đó không hiện lại khung chờ toàn trang.

  const {
    activeRecord,
    residencyStatus,
    historyRecords,
    page,
    pageSize,
    totalElements,
    sort,
    setSort,
    setPage,
    setPageSize,
    isLoading,
    hasLoaded,
    reload,
  } = useStudentResidencyRecord()

  const formatDate = (value: string | null | undefined) => {
    if (!value) return '—'
    try {
      return formatDateTime(new Date(value))
    } catch {
      return value
    }
  }

  const handleCopyInfo = () => {
    if (!activeRecord) return
    const textToCopy = `HỒ SƠ LƯU TRÚ KTX - SINH VIÊN: ${user?.fullName ?? 'Sinh viên'} (${user?.studentCode ?? activeRecord.studentCode ?? '—'})
- Tòa nhà: ${activeRecord.buildingName ?? '—'}
- Tầng: ${activeRecord.floorName ?? '—'}
- Phòng: ${activeRecord.roomCode ?? '—'}
- Giường: ${activeRecord.bedCode ?? '—'}
- Mã hồ sơ: ${activeRecord.code ?? activeRecord.id}
- Ngày hiệu lực: ${formatDate(activeRecord.effectiveDate)}`

    void navigator.clipboard.writeText(textToCopy)
    setCopied(true)
    notify(t('records.student.copied'), 'success')
    setTimeout(() => setCopied(false), 2500)
  }

  const renderHistoryCard = (record: ResidencyRecordResponse, index: number) => (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-app min-w-0 truncate font-semibold">
          <span className="text-app-muted mr-1.5 font-normal">
            #{(page - 1) * pageSize + index + 1}
          </span>
          {record.code ?? record.id}
        </p>
        {activeRecord?.id === record.id ? (
          <span className="soft-success status-badge shrink-0">
            {t('records.student.activeBadge')}
          </span>
        ) : (
          <span className="soft-neutral status-badge shrink-0">
            {t('records.student.endedBadge')}
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className={`${TYPE_CLASS[record.recordType]} status-badge shrink-0`}>
          {t(`records.type.${record.recordType}`)}
        </span>
        <span className="text-app-muted flex min-w-0 items-center gap-1 text-xs">
          <CalendarDays size={12} className="shrink-0" />
          <span className="truncate">{formatDate(record.effectiveDate)}</span>
        </span>
      </div>
      <div className="border-app-border flex items-center gap-2 border-t pt-2">
        <DoorOpen size={15} className="text-primary shrink-0" />
        <p className="text-app min-w-0 flex-1 truncate font-medium">
          {record.roomCode ?? '—'} · {record.buildingName ?? '—'}
          <span className="text-app-muted ml-1.5 text-xs font-normal">{record.bedCode ?? '—'}</span>
        </p>
        <Eye size={15} className="text-app-muted shrink-0" />
      </div>
    </div>
  )

  const columns: DataTableColumn<ResidencyRecordResponse>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      dataColumn: 'index',
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_record, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'id',
      header: t('records.table.id'),
      sortKey: 'id',
      cellClassName: 'text-app font-semibold',
      render: (record) => record.code ?? record.id,
    },
    {
      key: 'type',
      header: t('records.table.type'),
      sortKey: 'type',
      dataColumn: 'status',
      align: 'center',
      render: (record) => (
        <span className={`${TYPE_CLASS[record.recordType]} status-badge`}>
          {t(`records.type.${record.recordType}`)}
        </span>
      ),
    },
    {
      key: 'location',
      header: t('records.table.location'),
      sortKey: 'location',
      render: (record) => (
        <>
          <p className="text-app font-medium">
            {record.roomCode ?? '—'} · {record.buildingName ?? '—'}
          </p>
          <p className="text-app-muted mt-0.5 text-xs">{record.bedCode ?? '—'}</p>
        </>
      ),
    },
    {
      key: 'effectiveDate',
      header: t('records.table.effectiveDate'),
      sortKey: 'effectiveDate',
      align: 'center',
      cellClassName: 'text-app',
      render: (record) => formatDate(record.effectiveDate),
    },
    {
      key: 'activeStatus',
      header: t('records.student.activeStatus'),
      dataColumn: 'status',
      align: 'center',
      render: (record) =>
        activeRecord?.id === record.id ? (
          <span className="soft-success status-badge">{t('records.student.activeBadge')}</span>
        ) : (
          <span className="soft-neutral status-badge">{t('records.student.endedBadge')}</span>
        ),
    },
    createActionsColumn<ResidencyRecordResponse>({
      header: t('records.table.actions'),
      getActions: (record) => [
        {
          key: 'view',
          label: t('records.student.viewDetails'),
          icon: Eye,
          onClick: () => setSelectedRecord(record),
        },
      ],
    }),
  ]

  return (
    <div
      aria-busy={isLoading}
      className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden text-[13px]"
    >
      {/* Header */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <StudentSectionHeader
          itemId="student-residency-record"
          title={t('records.student.title')}
        />
        <div className="flex flex-wrap items-center gap-2">
          {activeRecord && (
            <button
              type="button"
              onClick={handleCopyInfo}
              className="border-app-border bg-surface text-app interactive-muted flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition"
            >
              {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
              <span className="hidden sm:inline">
                {copied ? t('records.student.copied') : t('records.student.copyInfo')}
              </span>
            </button>
          )}
          {/* <button
            type="button"
            onClick={handleDownloadCertificate}
            className="bg-primary text-on-primary interactive-primary flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition"
          >
            <Download size={14} />
            <span className="hidden sm:inline">{t('records.student.downloadRecord')}</span>
          </button> */}
          <button
            type="button"
            onClick={() => void reload()}
            title={t('common.refresh', { defaultValue: 'Tải lại' })}
            aria-label={t('common.refresh', { defaultValue: 'Tải lại' })}
            className="border-app-border bg-surface text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg border"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </header>

      {/* Content Container */}
      <div className="app-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
        {/* Active Residency Card */}
        <section
          aria-busy={!hasLoaded}
          className="border-app-border bg-surface flex h-[360px] shrink-0 flex-col overflow-hidden rounded-xl border p-3 sm:p-4"
        >
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-app-border pb-2.5 sm:pb-3">
            <div className="flex items-center gap-2">
              <FileBadge className="text-primary" size={18} />
              <h2 className="text-app text-sm font-semibold">
                {t('records.student.currentLocationCard')}
              </h2>
            </div>
            {!hasLoaded ? (
              <Skeleton className="h-6 w-28 rounded-full" />
            ) : activeRecord ? (
              residencyStatus && (
                <span className={`status-badge text-[13px] ${RESIDENCY_CLASSES[residencyStatus]}`}>
                  {t(`students.residencyStatus.${residencyStatus}`)}
                </span>
              )
            ) : (
              <span className="soft-danger status-badge text-[13px]">
                {t('records.student.statusInactive')}
              </span>
            )}
          </div>

          {!hasLoaded ? (
            <div
              className="mt-3 min-h-0 flex-1 space-y-3 overflow-hidden"
              aria-label={t('common.loading')}
            >
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                {Array.from({ length: 4 }, (_, index) => (
                  <div
                    key={index}
                    className="border-app-border bg-surface-muted flex min-w-0 flex-col rounded-lg border px-3 py-2 sm:py-3"
                  >
                    <Skeleton className="h-4 w-2/3" />
                    <div className="mt-0.5 flex items-center gap-2 sm:mt-1">
                      <Skeleton className="h-4 w-4" />
                      <Skeleton className="h-5 w-3/5" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-app-border grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg border p-3 sm:grid-cols-3">
                {Array.from({ length: 3 }, (_, index) => (
                  <div
                    key={index}
                    className={`space-y-1 ${index === 0 ? 'col-span-2 sm:col-span-1' : ''}`}
                  >
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-5 w-4/5" />
                  </div>
                ))}
              </div>
              <div className="border-app-border flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="w-2/3 space-y-2">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                </div>
                <Skeleton className="h-5 w-16" />
              </div>
            </div>
          ) : activeRecord ? (
            <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto sm:gap-4">
              {/* Location Grid Cards */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                <div className="border-app-border bg-surface-muted flex min-w-0 flex-col rounded-lg border px-3 py-2 sm:py-3">
                  <span className="text-app-muted text-xs">{t('records.student.building')}</span>
                  <div className="mt-0.5 flex min-w-0 items-center gap-2 sm:mt-1">
                    <Building2 size={16} className="text-primary" />
                    <strong className="text-app truncate text-sm font-semibold">
                      {activeRecord.buildingName ?? '—'}
                    </strong>
                  </div>
                </div>

                <div className="border-app-border bg-surface-muted flex min-w-0 flex-col rounded-lg border px-3 py-2 sm:py-3">
                  <span className="text-app-muted text-xs">{t('records.student.floor')}</span>
                  <div className="mt-0.5 flex min-w-0 items-center gap-2 sm:mt-1">
                    <Home size={16} className="text-primary" />
                    <strong className="text-app truncate text-sm font-semibold">
                      {activeRecord.floorName ?? '—'}
                    </strong>
                  </div>
                </div>

                <div className="border-app-border bg-surface-muted flex min-w-0 flex-col rounded-lg border px-3 py-2 sm:py-3">
                  <span className="text-app-muted text-xs">{t('records.student.room')}</span>
                  <div className="mt-0.5 flex min-w-0 items-center gap-2 sm:mt-1">
                    <DoorOpen size={16} className="text-primary" />
                    <strong className="text-app truncate text-sm font-semibold">
                      {activeRecord.roomCode ?? '—'}
                    </strong>
                  </div>
                </div>

                <div className="border-app-border bg-surface-muted flex min-w-0 flex-col rounded-lg border px-3 py-2 sm:py-3">
                  <span className="text-app-muted text-xs">{t('records.student.bed')}</span>
                  <div className="mt-0.5 flex min-w-0 items-center gap-2 sm:mt-1">
                    <BedDouble size={16} className="text-primary" />
                    <strong className="text-app truncate text-sm font-semibold">
                      {activeRecord.bedCode ?? '—'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Extra Metadata Row */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg border border-app-border bg-surface-muted/50 p-3 sm:grid-cols-3">
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <span className="text-app-muted block">{t('records.student.recordCode')}</span>
                  <strong className="text-app font-medium">
                    {activeRecord.code ?? activeRecord.id}
                  </strong>
                </div>

                <div className="min-w-0">
                  <span className="text-app-muted block">{t('records.student.effectiveDate')}</span>
                  <span className="text-app mt-0.5 flex items-start gap-1 font-medium">
                    <CalendarDays size={13} className="text-app-muted mt-0.5 shrink-0" />
                    {formatDate(activeRecord.effectiveDate)}
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="text-app-muted block">{t('records.student.linkedRequest')}</span>
                  <span className="text-app break-all font-medium">
                    {activeRecord.registrationId ??
                      activeRecord.roomTransferRequestId ??
                      activeRecord.roomCheckoutRequestId ??
                      '—'}
                  </span>
                </div>
              </div>

              {/* Ngày kết thúc lưu trú dự kiến = ngày thanh toán đăng ký + thời hạn đăng ký */}
              {activeRecord.expectedEndDate && (
                <ExpectedEnd
                  date={activeRecord.expectedEndDate}
                  period={activeRecord.pricingPeriod}
                  stayStartDate={activeRecord.stayStartDate}
                />
              )}

              {/* Room Transfer Comparison if applicable */}
              {(activeRecord.oldBuildingName ||
                activeRecord.oldRoomCode ||
                activeRecord.oldBedCode) && (
                <div className="border-app-border bg-surface-muted/30 rounded-lg border p-2.5 sm:p-3">
                  <span className="text-app-muted mb-1.5 block font-medium sm:mb-2">
                    {t('records.student.previousLocation')}
                  </span>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:gap-4">
                    <div className="border-app-border bg-surface min-w-0 rounded-lg border p-2">
                      <p className="text-app-muted text-xs">
                        {t('records.detail.previousLocation')}
                      </p>
                      <p className="text-app mt-0.5 break-words font-semibold">
                        {activeRecord.oldRoomCode ?? '—'} · {activeRecord.oldBuildingName ?? '—'}
                      </p>
                      <p className="text-app-muted text-xs">{activeRecord.oldBedCode ?? '—'}</p>
                    </div>

                    <ArrowRight className="text-primary shrink-0" size={18} />

                    <div className="border-app-border bg-surface min-w-0 rounded-lg border p-2">
                      <p className="text-app-muted text-xs">
                        {t('records.detail.currentLocation')}
                      </p>
                      <p className="text-app mt-0.5 break-words font-semibold">
                        {activeRecord.roomCode ?? '—'} · {activeRecord.buildingName ?? '—'}
                      </p>
                      <p className="text-app-muted text-xs">{activeRecord.bedCode ?? '—'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-app-muted grid min-h-0 flex-1 place-items-center py-8 text-center">
              {t('records.student.noActiveRecord')}
            </div>
          )}
        </section>

        {/* Sinh viên đang ở cùng phòng */}
        {hasLoaded && activeRecord && (
          <RoommatesCard roomKey={`${activeRecord.id}-${activeRecord.roomCode ?? ''}`} />
        )}

        {/* Residency History Table Section */}
        <section className="border-app-border bg-surface flex flex-col rounded-xl border md:min-h-[300px] md:flex-1 md:overflow-hidden">
          <div className="border-app-border shrink-0 border-b px-3 py-2.5">
            <h2 className="text-app text-sm font-semibold">{t('records.student.historyTitle')}</h2>
          </div>

          <div className="flex min-h-0 flex-col overflow-visible md:flex-1 md:overflow-hidden">
            <DataTable
              tableId="student-residency-history.list"
              columns={columns}
              rows={historyRecords}
              getRowKey={(record) => record.id}
              isLoading={isLoading}
              loadingVariant="skeleton"
              onRowClick={(record) => setSelectedRecord(record)}
              isRowSelected={(record) => selectedRecord?.id === record.id}
              minWidth={700}
              layoutPersistence={{ mode: 'local', scopeKey: user?.id ?? '' }}
              features={{
                pinning: { enabled: true },
                resizing: { enabled: true },
                sorting: {
                  enabled: true,
                  mode: 'server',
                  value: sort,
                  onChange: (next) => {
                    setSort(next)
                    setPage(1)
                  },
                },
              }}
              mobileGridColumns={3}
              renderCard={renderHistoryCard}
              emptyContent={t('records.table.empty')}
              pagination={{
                currentPage: page,
                pageSize,
                totalItems: totalElements,
                onPageChange: setPage,
                onPageSizeChange: setPageSize,
              }}
            />
          </div>
        </section>
      </div>

      {/* History Detail Modal */}
      {selectedRecord && (
        <div
          className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedRecord(null)
          }}
        >
          <div className="border-app-border bg-surface text-app flex w-full max-w-lg flex-col overflow-hidden rounded-xl border shadow-xl">
            {/* Modal Header */}
            <div className="border-app-border flex items-center justify-between border-b px-4 py-3">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-primary" />
                <h3 className="text-[18px] font-semibold">
                  {t('records.student.detailModalTitle')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="app-scrollbar max-h-[75vh] space-y-4 overflow-y-auto p-4 text-[13px]">
              <div className="flex items-center justify-between gap-2 border-b border-app-border pb-3">
                <div>
                  <span className="text-app-muted text-xs block">
                    {t('records.student.recordCode')}
                  </span>
                  <strong className="text-app truncate text-sm font-semibold">
                    {selectedRecord.code ?? selectedRecord.id}
                  </strong>
                </div>
                <span className={`${TYPE_CLASS[selectedRecord.recordType]} status-badge`}>
                  {t(`records.type.${selectedRecord.recordType}`)}
                </span>
              </div>

              {/* Location details */}
              <div className="space-y-2">
                <h4 className="text-app font-semibold">{t('records.detail.locationInfo')}</h4>
                <div className="grid grid-cols-2 gap-2 border border-app-border bg-surface-muted p-3 rounded-lg">
                  <div>
                    <span className="text-app-muted text-xs block">
                      {t('records.student.building')}
                    </span>
                    <span className="text-app font-medium">
                      {selectedRecord.buildingName ?? '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-app-muted text-xs block">
                      {t('records.student.floor')}
                    </span>
                    <span className="text-app font-medium">{selectedRecord.floorName ?? '—'}</span>
                  </div>
                  <div>
                    <span className="text-app-muted text-xs block">
                      {t('records.student.room')}
                    </span>
                    <span className="text-app font-medium">{selectedRecord.roomCode ?? '—'}</span>
                  </div>
                  <div>
                    <span className="text-app-muted text-xs block">{t('records.student.bed')}</span>
                    <span className="text-app font-medium">{selectedRecord.bedCode ?? '—'}</span>
                  </div>
                </div>
              </div>

              {/* Previous location if available */}
              {(selectedRecord.oldBuildingName ||
                selectedRecord.oldRoomCode ||
                selectedRecord.oldBedCode) && (
                <div className="space-y-2">
                  <h4 className="text-app font-semibold">{t('records.detail.previousLocation')}</h4>
                  <div className="border border-app-border bg-surface-muted/50 p-3 rounded-lg">
                    <p className="text-app font-medium">
                      {selectedRecord.oldRoomCode ?? '—'} · {selectedRecord.oldBuildingName ?? '—'}
                    </p>
                    <p className="text-app-muted text-xs mt-0.5">
                      {selectedRecord.oldBedCode ?? '—'}
                    </p>
                  </div>
                </div>
              )}

              {/* Dates and linked requests */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="border border-app-border bg-surface-muted/30 p-2.5 rounded-lg">
                    <span className="text-app-muted text-xs block">
                      {t('records.student.effectiveDate')}
                    </span>
                    <span className="text-app font-medium">
                      {formatDate(selectedRecord.effectiveDate)}
                    </span>
                  </div>
                  <div className="border border-app-border bg-surface-muted/30 p-2.5 rounded-lg">
                    <span className="text-app-muted text-xs block">
                      {t('records.detail.linkedRequest')}
                    </span>
                    <span className="text-app font-medium">
                      {selectedRecord.registrationId ??
                        selectedRecord.roomTransferRequestId ??
                        selectedRecord.roomCheckoutRequestId ??
                        '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Ended reason if applicable */}
              {selectedRecord.endedReason && (
                <div className="space-y-1">
                  <h4 className="text-app font-semibold">{t('records.detail.endedReason')}</h4>
                  <p className="border border-app-border bg-surface-muted text-app p-3 rounded-lg leading-relaxed">
                    {selectedRecord.endedReason}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="border-app-border flex shrink-0 justify-end border-t px-4 py-3">
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="border-app-border bg-surface text-app interactive-muted rounded-lg border px-4 py-2 font-medium"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
