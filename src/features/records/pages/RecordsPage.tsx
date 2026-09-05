import {
  ArrowRightLeft,
  Download,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react'
import type { TFunction } from 'i18next'
import { Button, Dropdown, Pagination } from '../../../common/components'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { MOCK_RECORDS } from '../../../mocks/records.mock'
import type { ResidencyRecord, RecordStatus, RecordType } from '../../../common/types'

import { CancelRecordModal } from '../components/modals/CancelRecordModal'
import { CheckoutModal } from '../components/modals/CheckoutModal'
import { ExtendRecordModal } from '../components/modals/ExtendRecordModal'
import { TransferBedModal } from '../components/modals/TransferBedModal'
import { TransferRoomModal } from '../components/modals/TransferRoomModal'

const STATUS_MAP = (t: TFunction): Record<RecordStatus, { label: string; cls: string }> => ({
  draft: { label: t('records.status.draft'), cls: 'bg-surface-muted text-app-muted' },
  pending_payment: { label: t('records.status.pendingPayment'), cls: 'soft-warning' },
  active: { label: t('records.status.active'), cls: 'soft-success' },
  expired: { label: t('records.status.expired'), cls: 'soft-warning' },
  ended: { label: t('records.status.ended'), cls: 'soft-primary' },
  cancelled: { label: t('records.status.cancelled'), cls: 'soft-danger' },
})

const TYPE_MAP = (t: TFunction): Record<RecordType, { label: string; cls: string }> => ({
  new: { label: t('records.type.new'), cls: 'soft-primary' },
  extension: { label: t('records.type.extension'), cls: 'soft-accent' },
  room_transfer: { label: t('records.type.roomTransfer'), cls: 'soft-warning' },
  bed_transfer: { label: t('records.type.bedTransfer'), cls: 'soft-warning' },
})

type RecordAction = 'extend' | 'transfer_room' | 'transfer_bed' | 'checkout' | 'cancel'

function RecordDetailPanel({
  record,
  onClose,
  onAction,
}: {
  record: ResidencyRecord
  onClose: () => void
  onAction: (action: RecordAction) => void
}) {
  const { t, i18n } = useTranslation()
  const isDraftOrPending = record.status === 'draft' || record.status === 'pending_payment'
  const isActive = record.status === 'active'
  const statusMap = STATUS_MAP(t)
  const typeMap = TYPE_MAP(t)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const paymentStatus = {
    completed: { label: t('records.payment.completed'), cls: 'soft-success' },
    pending: { label: t('records.payment.pending'), cls: 'soft-warning' },
    none: { label: t('records.payment.unpaid'), cls: 'bg-surface-muted text-app-muted' },
  }[record.paymentStatus]

  return (
    <div className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border shadow-2xl">
        <div className="border-app-border flex shrink-0 items-center justify-between border-b px-5 py-4">
          <div className="text-app flex min-w-0 items-center gap-2 text-[18px] font-semibold leading-7">
            {t('records.detail.title')}
            <span className="bg-surface-muted text-app rounded-lg px-2 py-0.5 text-[13px] font-semibold">
              {record.contractCode}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted hover:bg-surface-muted flex items-center justify-center rounded-full p-1 transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="app-scrollbar flex flex-1 flex-col gap-5 overflow-y-auto p-5">
          {/* Action Toolbar */}
          <div className="flex gap-2 flex-wrap pb-4 border-b border-app-border">
            {isActive && (
              <>
                <button
                  onClick={() => onAction('extend')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-[13px] font-medium hover:bg-primary/10 transition"
                >
                  <RefreshCw size={14} /> {t('records.actions.extend')}
                </button>
                <button
                  onClick={() => onAction('transfer_room')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 text-accent text-[13px] font-medium hover:bg-accent/10 transition"
                >
                  <ArrowRightLeft size={14} /> {t('records.actions.transferRoom')}
                </button>
                <button
                  onClick={() => onAction('transfer_bed')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success/10 text-success text-[13px] font-medium hover:bg-success/10 transition"
                >
                  <ArrowRightLeft size={14} /> {t('records.actions.transferBed')}
                </button>
                <button
                  onClick={() => onAction('checkout')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-warning/10 text-warning text-[13px] font-medium hover:bg-warning/10 transition"
                >
                  <LogOut size={14} /> {t('records.actions.checkout')}
                </button>
              </>
            )}
            {isDraftOrPending && (
              <button
                onClick={() => onAction('cancel')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-danger/10 text-danger text-[13px] font-medium hover:bg-danger/10 transition"
              >
                <XCircle size={14} /> {t('records.actions.cancel')}
              </button>
            )}
            {!isActive && !isDraftOrPending && (
              <div className="text-[13px] text-app-muted italic">
                {t('records.detail.noMoreActions', {
                  status: statusMap[record.status].label.toLowerCase(),
                })}
              </div>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* THÔNG TIN SINH VIÊN */}
            <div className="flex flex-col gap-2">
              <div className="text-app text-sm font-semibold">
                {t('records.detail.studentInfo')}
              </div>
              <div className="p-4 bg-surface-muted rounded-xl border border-app-border flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex justify-center items-center font-bold text-primary">
                    {record.studentName.charAt(0)}
                  </div>
                  <div>
                    <div className="text-app font-bold">{record.studentName}</div>
                    <div className="text-app-muted text-[13px] mt-0.5">{record.studentId}</div>
                  </div>
                </div>
                <div className="flex justify-between items-center text-[13px]">
                  <span className="text-app-muted">{t('records.detail.class')}:</span>
                  <span className="font-medium">{record.className}</span>
                </div>
              </div>
            </div>

            {/* LỊCH SỬ CHUYỂN TIẾP */}
            <div className="flex flex-col gap-2">
              <div className="text-app text-sm font-semibold">
                {t('records.detail.transitionInfo')}
              </div>
              <div className="p-4 bg-warning/10 rounded-xl border border-warning/50 flex flex-col gap-2 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-app-muted">{t('records.detail.recordType')}:</span>
                  <span className={`${typeMap[record.recordType].cls} status-badge`}>
                    {typeMap[record.recordType].label}
                  </span>
                </div>
                {record.oldLocation && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-app-muted">{t('records.detail.previousRoom')}:</span>
                      <span className="font-medium">
                        {record.oldLocation.roomCode} ({record.oldLocation.buildingName})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-app-muted">{t('records.detail.previousBed')}:</span>
                      <span className="font-medium">{record.oldLocation.bedCode}</span>
                    </div>
                  </>
                )}
                {!record.oldLocation && (
                  <div className="text-app-muted italic text-center mt-2">
                    {t('records.detail.noTransitionData')}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* THÔNG TIN HỢP ĐỒNG */}
          <div className="flex flex-col gap-2">
            <div className="text-app text-sm font-semibold">{t('records.detail.stayInfo')}</div>
            <div className="p-4 rounded-xl border border-app-border flex flex-col gap-3 text-[13px]">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col">
                  <span className="text-app-muted mb-1 text-[13px]">
                    {t('records.detail.building')}
                  </span>
                  <span className="font-medium">{record.buildingName}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-app-muted mb-1 text-[13px]">
                    {t('records.detail.roomBed')}
                  </span>
                  <span className="font-medium">
                    {record.roomCode} - {record.bedCode}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-app-muted mb-1 text-[13px]">
                    {t('records.detail.contractPeriod')}
                  </span>
                  <span className="font-medium">
                    {record.startDate} {t('records.table.to')} {record.endDate}{' '}
                    {t('records.table.monthCount', { count: record.durationMonths })}
                  </span>
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-app-muted mb-1 text-[13px]">
                    {t('records.table.status')}
                  </span>
                  <span className={`${statusMap[record.status].cls} status-badge`}>
                    {statusMap[record.status].label}
                  </span>
                </div>
              </div>

              {(record.actualCheckoutDate || record.cancelledDate) && (
                <div className="mt-2 pt-3 border-t border-app-border grid grid-cols-2 gap-y-3">
                  {record.actualCheckoutDate && (
                    <>
                      <div className="flex flex-col">
                        <span className="text-app-muted text-[13px] mb-1">
                          {t('records.detail.actualCheckoutDate')}
                        </span>
                        <span className="font-medium text-primary">
                          {record.actualCheckoutDate}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-app-muted mb-1 text-[13px]">
                          {t('records.detail.endedReason')}
                        </span>
                        <span className="font-medium">{record.endedReason || '—'}</span>
                      </div>
                    </>
                  )}
                  {record.cancelledDate && (
                    <>
                      <div className="flex flex-col">
                        <span className="text-app-muted mb-1 text-[13px]">
                          {t('records.detail.cancelledDate')}
                        </span>
                        <span className="font-medium text-danger">{record.cancelledDate}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-app-muted mb-1 text-[13px]">
                          {t('records.detail.cancelReason')}
                        </span>
                        <span className="font-medium">{record.cancelReason || '—'}</span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* THÔNG TIN TÀI CHÍNH */}
          <div className="flex flex-col gap-2">
            <div className="text-app text-sm font-semibold">
              {t('records.detail.financialInfo')}
            </div>
            <div className="p-4 rounded-xl border border-app-border flex flex-col gap-3 text-[13px]">
              <div className="flex justify-between items-center">
                <span className="text-app-muted">{t('records.detail.monthlyRoomFee')}</span>
                <span className="font-medium">
                  {record.roomPrice.toLocaleString(locale)} {t('records.currency')}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-app-muted">{t('records.detail.deposit')}</span>
                <span className="font-medium">
                  {record.deposit.toLocaleString(locale)} {t('records.currency')}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-app-border">
                <span className="text-app font-semibold">{t('records.detail.totalPayment')}</span>
                <span className="font-semibold text-sm text-primary">
                  {record.totalAmount.toLocaleString(locale)} {t('records.currency')}
                </span>
              </div>

              <div className="flex justify-between items-center mt-1">
                <span className="text-app-muted">{t('records.detail.paymentStatus')}</span>
                <span className={`${paymentStatus.cls} status-badge`}>{paymentStatus.label}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-surface-muted border-app-border flex shrink-0 items-center justify-end gap-3 border-t p-4">
          <Button variant="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
          <Button>
            <span className="flex items-center gap-2">
              <Download size={14} /> {t('records.actions.downloadContract')}
            </span>
          </Button>
        </div>
      </div>
    </div>
  )
}

export function RecordsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [buildingFilter, setBuildingFilter] = useState('all')

  const [selectedRecord, setSelectedRecord] = useState<ResidencyRecord | null>(null)

  // Modals state
  const [activeModal, setActiveModal] = useState<RecordAction | null>(null)

  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const statusMap = STATUS_MAP(t)
  const typeMap = TYPE_MAP(t)
  const statusCounts = {
    all: MOCK_RECORDS.length,
    draft: MOCK_RECORDS.filter((record) => record.status === 'draft').length,
    pending_payment: MOCK_RECORDS.filter((record) => record.status === 'pending_payment').length,
    active: MOCK_RECORDS.filter((record) => record.status === 'active').length,
    expired: MOCK_RECORDS.filter((record) => record.status === 'expired').length,
    ended: MOCK_RECORDS.filter((record) => record.status === 'ended').length,
    cancelled: MOCK_RECORDS.filter((record) => record.status === 'cancelled').length,
  }

  // Filter logic
  const filtered = MOCK_RECORDS.filter((r) => {
    const matchSearch =
      r.studentName.toLowerCase().includes(search.toLowerCase()) ||
      r.contractCode.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || r.status === statusFilter
    const matchType = typeFilter === 'all' || r.recordType === typeFilter
    const matchBuilding = buildingFilter === 'all' || r.buildingName === buildingFilter
    return matchSearch && matchStatus && matchType && matchBuilding
  })

  const safePage = Math.min(currentPage, Math.max(1, Math.ceil(filtered.length / pageSize)))
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setTypeFilter('all')
    setBuildingFilter('all')
    setCurrentPage(1)
  }

  const handleAction = (action: RecordAction) => {
    setActiveModal(action)
  }

  const handleConfirmAction = () => {
    notify(t('common.actionRecorded'), 'success')
    setActiveModal(null)
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden text-[13px]">
      {/* Modals */}
      {activeModal === 'cancel' && selectedRecord && (
        <CancelRecordModal
          record={selectedRecord}
          onClose={() => setActiveModal(null)}
          onConfirm={handleConfirmAction}
        />
      )}
      {activeModal === 'checkout' && selectedRecord && (
        <CheckoutModal
          record={selectedRecord}
          onClose={() => setActiveModal(null)}
          onConfirm={handleConfirmAction}
        />
      )}
      {activeModal === 'extend' && selectedRecord && (
        <ExtendRecordModal
          record={selectedRecord}
          onClose={() => setActiveModal(null)}
          onConfirm={handleConfirmAction}
        />
      )}
      {activeModal === 'transfer_bed' && selectedRecord && (
        <TransferBedModal
          record={selectedRecord}
          onClose={() => setActiveModal(null)}
          onConfirm={handleConfirmAction}
        />
      )}
      {activeModal === 'transfer_room' && selectedRecord && (
        <TransferRoomModal
          record={selectedRecord}
          onClose={() => setActiveModal(null)}
          onConfirm={handleConfirmAction}
        />
      )}

      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('records.title')}</h1>
        <Button variant="secondary">
          <span className="flex items-center gap-2">
            <Download size={16} /> {t('records.export')}
          </span>
        </Button>
      </header>

      <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        {/* Filters */}
        <div className="border-app-border grid shrink-0 gap-2 border-b p-3 md:grid-cols-2 xl:grid-cols-[minmax(240px,1fr)_repeat(3,190px)_auto]">
          <label className="focus-group border-app-border bg-surface-muted flex min-w-0 items-center rounded-lg border px-3">
            <Search size={16} className="text-app-muted shrink-0" />
            <input
              type="text"
              placeholder={t('records.filters.search')}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          <Dropdown
            value={buildingFilter}
            onChange={(val) => {
              setBuildingFilter(val)
              setCurrentPage(1)
            }}
            options={[
              { value: 'all', label: t('records.filters.allBuildings') },
              { value: 'Tòa A', label: 'Tòa A' },
              { value: 'Tòa B', label: 'Tòa B' },
              { value: 'Tòa C', label: 'Tòa C' },
            ]}
          />
          <Dropdown
            value={typeFilter}
            onChange={(val) => {
              setTypeFilter(val)
              setCurrentPage(1)
            }}
            options={[
              { value: 'all', label: t('records.filters.allTypes') },
              ...(['new', 'extension', 'room_transfer', 'bed_transfer'] as const).map((value) => ({
                value,
                label: typeMap[value].label,
              })),
            ]}
          />
          <Dropdown
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val)
              setCurrentPage(1)
            }}
            options={[
              {
                value: 'all',
                label: `${t('records.filters.allStatuses')} (${statusCounts.all})`,
              },
              ...(
                ['draft', 'pending_payment', 'active', 'expired', 'ended', 'cancelled'] as const
              ).map((value) => ({
                value,
                label: `${statusMap[value].label} (${statusCounts[value]})`,
              })),
            ]}
          />
          <Button variant="secondary" onClick={resetFilters}>
            <span className="flex items-center justify-center gap-2 whitespace-nowrap">
              <RotateCcw size={15} /> {t('records.filters.reset')}
            </span>
          </Button>
        </div>

        {/* Table */}
        <div className="min-h-0 flex-1 overflow-hidden">
          <div className="app-scrollbar h-full overflow-auto">
            <table className="w-full min-w-[1180px] border-collapse whitespace-nowrap text-left">
              <colgroup>
                <col className="w-[72px]" />
                <col className="w-[160px]" />
                <col className="w-[150px]" />
                <col />
                <col className="w-[210px]" />
                <col className="w-[240px]" />
                <col className="w-[180px]" />
                <col className="w-[180px]" />
              </colgroup>
              <thead className="table-head text-app-muted sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">{t('common.sequenceNumber')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('records.table.code')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('records.table.type')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('records.table.student')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('records.table.location')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('records.table.duration')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('records.table.status')}</th>
                  <th className="px-4 py-2.5 font-semibold">{t('records.table.total')}</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-app-muted">
                      {t('records.table.empty')}
                    </td>
                  </tr>
                ) : (
                  paginated.map((r, index) => {
                    const isSelected = selectedRecord?.id === r.id
                    return (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedRecord(r)}
                        className={`cursor-pointer ${isSelected ? 'bg-secondary/20' : 'hover:bg-secondary/10'}`}
                      >
                        <td data-column="index" className="text-app-muted px-4 py-3">
                          {(safePage - 1) * pageSize + index + 1}
                        </td>
                        <td className="text-app px-4 py-3 font-semibold">{r.contractCode}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`${typeMap[r.recordType].cls} status-badge`}>
                            {typeMap[r.recordType].label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-app font-semibold">{r.studentName}</div>
                          <div className="text-app-muted">{r.studentId}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-app font-semibold">
                            {r.roomCode} - {r.buildingName}
                          </div>
                          <div className="text-app-muted">{r.bedCode}</div>
                        </td>
                        <td className="text-app-muted px-4 py-3 text-center">
                          <div>
                            {r.startDate} <span>{t('records.table.to')}</span> {r.endDate}
                          </div>
                          <div>{t('records.table.monthCount', { count: r.durationMonths })}</div>
                        </td>
                        <td data-column="status" className="px-4 py-3">
                          <span className={`${statusMap[r.status].cls} status-badge`}>
                            {statusMap[r.status].label}
                          </span>
                        </td>
                        <td className="text-app px-4 py-3 text-right font-semibold">
                          {r.totalAmount.toLocaleString(locale)} {t('records.currency')}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="border-app-border shrink-0 border-t p-3">
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            onPageChange={setCurrentPage}
          />
        </div>
      </section>

      {/* Right Sidebar */}
      {selectedRecord && (
        <RecordDetailPanel
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
          onAction={handleAction}
        />
      )}
    </div>
  )
}
