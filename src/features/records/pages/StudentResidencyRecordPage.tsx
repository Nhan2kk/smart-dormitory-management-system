import {
  ArrowRight,
  BedDouble,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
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
import { Pagination } from '../../../common/components'
import type { ResidencyRecordResponse, ResidencyRecordType } from '../../../common/types'
import { useStudentResidencyRecord } from '../hooks/useStudentResidencyRecord'

const TYPE_CLASS: Record<ResidencyRecordType, string> = {
  new: 'soft-primary',
  room_transfer: 'soft-warning',
  checkout: 'soft-danger',
}

export function StudentResidencyRecordPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const [copied, setCopied] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<ResidencyRecordResponse | null>(null)

  const {
    activeRecord,
    historyRecords,
    page,
    pageSize,
    totalElements,
    setPage,
    setPageSize,
    isLoading,
    reload,
  } = useStudentResidencyRecord()

  const formatDate = (value: string | null | undefined) => {
    if (!value) return '—'
    try {
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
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

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden text-[13px]">
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('records.student.title')}</h1>
        <div className="flex items-center gap-2">
          {activeRecord && (
            <button
              type="button"
              onClick={handleCopyInfo}
              className="border-app-border bg-surface text-app interactive-muted flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-medium transition"
            >
              {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
              <span>{copied ? t('records.student.copied') : t('records.student.copyInfo')}</span>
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
        <section className="border-app-border bg-surface flex shrink-0 flex-col rounded-xl border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-app-border pb-3">
            <div className="flex items-center gap-2">
              <FileBadge className="text-primary" size={18} />
              <h2 className="text-app text-sm font-semibold">
                {t('records.student.currentLocationCard')}
              </h2>
            </div>
            {activeRecord ? (
              <span className="soft-success status-badge text-[13px] flex items-center gap-1">
                <CheckCircle2 size={13} />
                {t('records.student.statusActive')}
              </span>
            ) : (
              <span className="soft-danger status-badge text-[13px] flex items-center gap-1">
                <Clock size={13} />
                {t('records.student.statusInactive')}
              </span>
            )}
          </div>

          {activeRecord ? (
            <div className="mt-3 flex flex-col gap-4">
              {/* Location Grid Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="border-app-border bg-surface-muted flex flex-col rounded-lg border p-3">
                  <span className="text-app-muted text-xs">{t('records.student.building')}</span>
                  <div className="mt-1 flex items-center gap-2">
                    <Building2 size={16} className="text-primary" />
                    <strong className="text-app text-sm font-semibold">
                      {activeRecord.buildingName ?? '—'}
                    </strong>
                  </div>
                </div>

                <div className="border-app-border bg-surface-muted flex flex-col rounded-lg border p-3">
                  <span className="text-app-muted text-xs">{t('records.student.floor')}</span>
                  <div className="mt-1 flex items-center gap-2">
                    <Home size={16} className="text-primary" />
                    <strong className="text-app text-sm font-semibold">
                      {activeRecord.floorName ?? '—'}
                    </strong>
                  </div>
                </div>

                <div className="border-app-border bg-surface-muted flex flex-col rounded-lg border p-3">
                  <span className="text-app-muted text-xs">{t('records.student.room')}</span>
                  <div className="mt-1 flex items-center gap-2">
                    <DoorOpen size={16} className="text-primary" />
                    <strong className="text-app text-sm font-semibold">
                      {activeRecord.roomCode ?? '—'}
                    </strong>
                  </div>
                </div>

                <div className="border-app-border bg-surface-muted flex flex-col rounded-lg border p-3">
                  <span className="text-app-muted text-xs">{t('records.student.bed')}</span>
                  <div className="mt-1 flex items-center gap-2">
                    <BedDouble size={16} className="text-primary" />
                    <strong className="text-app text-sm font-semibold">
                      {activeRecord.bedCode ?? '—'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Extra Metadata Row */}
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-app-border bg-surface-muted/50 p-3 sm:grid-cols-3">
                <div className="min-w-0">
                  <span className="text-app-muted block">{t('records.student.recordCode')}</span>
                  <strong className="text-app font-medium">
                    {activeRecord.code ?? activeRecord.id}
                  </strong>
                </div>

                <div className="min-w-0">
                  <span className="text-app-muted block">{t('records.student.effectiveDate')}</span>
                  <span className="text-app font-medium flex items-center gap-1 mt-0.5">
                    <CalendarDays size={13} className="text-app-muted" />
                    {formatDate(activeRecord.effectiveDate)}
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="text-app-muted block">{t('records.student.linkedRequest')}</span>
                  <span className="text-app font-medium">
                    {activeRecord.registrationId ??
                      activeRecord.roomTransferRequestId ??
                      activeRecord.roomCheckoutRequestId ??
                      '—'}
                  </span>
                </div>
              </div>

              {/* Room Transfer Comparison if applicable */}
              {(activeRecord.oldBuildingName ||
                activeRecord.oldRoomCode ||
                activeRecord.oldBedCode) && (
                <div className="border-app-border bg-surface-muted/30 rounded-lg border p-3">
                  <span className="text-app-muted mb-2 block font-medium">
                    {t('records.student.previousLocation')}
                  </span>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
                    <div className="border-app-border bg-surface rounded-lg border p-2.5">
                      <p className="text-app-muted text-xs">
                        {t('records.detail.previousLocation')}
                      </p>
                      <p className="text-app font-semibold mt-0.5">
                        {activeRecord.oldRoomCode ?? '—'} · {activeRecord.oldBuildingName ?? '—'}
                      </p>
                      <p className="text-app-muted text-xs">{activeRecord.oldBedCode ?? '—'}</p>
                    </div>

                    <ArrowRight className="text-primary shrink-0" size={18} />

                    <div className="border-app-border bg-surface rounded-lg border p-2.5">
                      <p className="text-app-muted text-xs">
                        {t('records.detail.currentLocation')}
                      </p>
                      <p className="text-app font-semibold mt-0.5">
                        {activeRecord.roomCode ?? '—'} · {activeRecord.buildingName ?? '—'}
                      </p>
                      <p className="text-app-muted text-xs">{activeRecord.bedCode ?? '—'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-app-muted py-8 text-center">
              {t('records.student.noActiveRecord')}
            </div>
          )}
        </section>

        {/* Residency History Table Section */}
        <section className="border-app-border bg-surface flex flex-1 flex-col min-h-[300px] overflow-hidden rounded-xl border">
          <div className="border-app-border shrink-0 border-b p-3">
            <h2 className="text-app text-sm font-semibold">{t('records.student.historyTitle')}</h2>
          </div>

          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[700px] border-collapse whitespace-nowrap text-left">
              <thead className="table-head text-app-muted sticky top-0 z-10">
                <tr>
                  <th className="px-3 py-2.5 font-semibold text-center">
                    {t('common.sequenceNumber')}
                  </th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.id')}</th>
                  <th className="px-3 py-2.5 font-semibold text-center">
                    {t('records.table.type')}
                  </th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.location')}</th>
                  <th className="px-3 py-2.5 font-semibold">{t('records.table.effectiveDate')}</th>
                  <th className="px-3 py-2.5 font-semibold text-center">
                    {t('records.student.activeStatus')}
                  </th>
                  <th className="px-3 py-2.5 font-semibold text-center">
                    {t('records.table.actions')}
                  </th>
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
                  historyRecords.map((record, index) => {
                    const isActive = activeRecord?.id === record.id
                    return (
                      <tr
                        key={record.id}
                        onClick={() => setSelectedRecord(record)}
                        className={`border-app-border cursor-pointer border-b transition hover:bg-surface-muted ${
                          selectedRecord?.id === record.id ? 'bg-surface-muted' : ''
                        }`}
                      >
                        <td data-column="index" className="text-app-muted px-3 py-2.5 text-center">
                          {(page - 1) * pageSize + index + 1}
                        </td>
                        <td className="text-app px-3 py-2.5 font-semibold">
                          {record.code ?? record.id}
                        </td>
                        <td data-column="status" className="px-3 py-2.5 text-center">
                          <span className={`${TYPE_CLASS[record.recordType]} status-badge`}>
                            {t(`records.type.${record.recordType}`)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="text-app font-medium">
                            {record.roomCode ?? '—'} · {record.buildingName ?? '—'}
                          </p>
                          <p className="text-app-muted text-xs mt-0.5">{record.bedCode ?? '—'}</p>
                        </td>
                        <td className="text-app px-3 py-2.5">{formatDate(record.effectiveDate)}</td>
                        <td data-column="status" className="px-3 py-2.5 text-center">
                          {isActive ? (
                            <span className="soft-success status-badge">
                              {t('records.student.activeBadge')}
                            </span>
                          ) : (
                            <span className="soft-neutral status-badge">
                              {t('records.student.endedBadge')}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            title={t('records.student.viewDetails')}
                            aria-label={t('records.student.viewDetails')}
                            onClick={(event) => {
                              event.stopPropagation()
                              setSelectedRecord(record)
                            }}
                            className="text-app-muted interactive-muted inline-grid h-8 w-8 place-items-center rounded-lg"
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                {!isLoading && historyRecords.length === 0 && (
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
                  <strong className="text-app text-sm font-semibold">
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
