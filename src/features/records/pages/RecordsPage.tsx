import {
  Download,
  Search,
  X,
  FileText,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  LogOut,
  ArrowRightLeft,
  XCircle,
} from 'lucide-react'
import { Dropdown, Pagination } from '../../../common/components'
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

const STATUS_MAP: Record<RecordStatus, { label: string; cls: string }> = {
  draft: { label: 'Nháp', cls: 'bg-surface-muted text-app-muted' },
  pending_payment: { label: 'Chờ thanh toán', cls: 'bg-warning/10 text-warning' },
  active: { label: 'Có hiệu lực', cls: 'bg-success/10 text-success' },
  expired: { label: 'Hết hiệu lực', cls: 'bg-warning/10 text-warning' },
  ended: { label: 'Đã kết thúc', cls: 'bg-primary/10 text-primary' },
  cancelled: { label: 'Đã hủy', cls: 'bg-danger/10 text-danger' },
}

const TYPE_MAP: Record<RecordType, { label: string; cls: string }> = {
  new: { label: 'Mới', cls: 'bg-primary/10 text-primary' },
  extension: { label: 'Gia hạn', cls: 'bg-accent/10 text-accent' },
  room_transfer: { label: 'Chuyển phòng', cls: 'bg-warning/10 text-warning' },
  bed_transfer: { label: 'Chuyển giường', cls: 'bg-warning/10 text-warning' },
}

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
  const isDraftOrPending = record.status === 'draft' || record.status === 'pending_payment'
  const isActive = record.status === 'active'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="flex w-full max-w-3xl max-h-[90vh] flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="shrink-0 p-5 border-b border-app-border flex justify-between items-center bg-surface-muted">
          <div className="flex flex-col">
            <div className="text-app flex items-center gap-2 text-sm font-semibold leading-7">
              Chi tiết hồ sơ
              <span className="px-2 py-0.5 rounded bg-surface-muted text-app text-[13px] font-semibold">
                {record.contractCode}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex justify-center items-center text-app-muted hover:text-app-muted transition p-1 bg-surface rounded-full shadow-sm border border-app-border"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5">
          {/* Action Toolbar */}
          <div className="flex gap-2 flex-wrap pb-4 border-b border-app-border">
            {isActive && (
              <>
                <button
                  onClick={() => onAction('extend')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-[13px] font-medium hover:bg-primary/10 transition"
                >
                  <RefreshCw size={14} /> Gia hạn
                </button>
                <button
                  onClick={() => onAction('transfer_room')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 text-accent text-[13px] font-medium hover:bg-accent/10 transition"
                >
                  <ArrowRightLeft size={14} /> Chuyển phòng
                </button>
                <button
                  onClick={() => onAction('transfer_bed')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success/10 text-success text-[13px] font-medium hover:bg-success/10 transition"
                >
                  <ArrowRightLeft size={14} /> Chuyển giường
                </button>
                <button
                  onClick={() => onAction('checkout')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-warning/10 text-warning text-[13px] font-medium hover:bg-warning/10 transition"
                >
                  <LogOut size={14} /> Trả phòng
                </button>
              </>
            )}
            {isDraftOrPending && (
              <button
                onClick={() => onAction('cancel')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-danger/10 text-danger text-[13px] font-medium hover:bg-danger/10 transition"
              >
                <XCircle size={14} /> Hủy hồ sơ
              </button>
            )}
            {!isActive && !isDraftOrPending && (
              <div className="text-[13px] text-app-muted italic">
                Hồ sơ đã {STATUS_MAP[record.status].label.toLowerCase()}, không thể thao tác thêm.
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-5">
            {/* THÔNG TIN SINH VIÊN */}
            <div className="flex flex-col gap-2">
              <div className="text-app text-[13px] font-semibold uppercase tracking-tight">
                THÔNG TIN SINH VIÊN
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
                  <span className="text-app-muted">Lớp:</span>
                  <span className="font-medium">{record.className}</span>
                </div>
              </div>
            </div>

            {/* LỊCH SỬ CHUYỂN TIẾP */}
            <div className="flex flex-col gap-2">
              <div className="text-app text-[13px] font-semibold uppercase tracking-tight">
                THÔNG TIN CHUYỂN TIẾP
              </div>
              <div className="p-4 bg-warning/10 rounded-xl border border-warning/50 flex flex-col gap-2 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-app-muted">Loại hồ sơ:</span>
                  <span
                    className={`inline-flex px-2 py-0.5 rounded text-[13px] font-semibold ${TYPE_MAP[record.recordType].cls}`}
                  >
                    {TYPE_MAP[record.recordType].label}
                  </span>
                </div>
                {record.oldLocation && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Từ phòng:</span>
                      <span className="font-medium">
                        {record.oldLocation.roomCode} ({record.oldLocation.buildingName})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-app-muted">Từ giường:</span>
                      <span className="font-medium">{record.oldLocation.bedCode}</span>
                    </div>
                  </>
                )}
                {!record.oldLocation && (
                  <div className="text-app-muted italic text-center mt-2">
                    Không có dữ liệu chuyển tiếp
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* THÔNG TIN HỢP ĐỒNG */}
          <div className="flex flex-col gap-2">
            <div className="text-app text-[13px] font-semibold uppercase tracking-tight">
              THÔNG TIN LƯU TRÚ
            </div>
            <div className="p-4 rounded-xl border border-app-border flex flex-col gap-3 text-[13px]">
              <div className="grid grid-cols-2 gap-y-3">
                <div className="flex flex-col">
                  <span className="text-app-muted text-[13px] mb-1">Tòa nhà</span>
                  <span className="font-medium">{record.buildingName}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-app-muted text-[13px] mb-1">Phòng - Giường</span>
                  <span className="font-medium">
                    {record.roomCode} - {record.bedCode}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-app-muted text-[13px] mb-1">Thời gian hợp đồng</span>
                  <span className="font-medium">
                    {record.startDate} tới {record.endDate} ({record.durationMonths} tháng)
                  </span>
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-app-muted text-[13px] mb-1">Trạng thái</span>
                  <span className={`status-badge text-[13px] ${STATUS_MAP[record.status].cls}`}>
                    {STATUS_MAP[record.status].label}
                  </span>
                </div>
              </div>

              {(record.actualCheckoutDate || record.cancelledDate) && (
                <div className="mt-2 pt-3 border-t border-app-border grid grid-cols-2 gap-y-3">
                  {record.actualCheckoutDate && (
                    <>
                      <div className="flex flex-col">
                        <span className="text-app-muted text-[13px] mb-1">
                          Ngày trả phòng thực tế
                        </span>
                        <span className="font-medium text-primary">
                          {record.actualCheckoutDate}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-app-muted text-[13px] mb-1">Lý do kết thúc</span>
                        <span className="font-medium">{record.endedReason || '—'}</span>
                      </div>
                    </>
                  )}
                  {record.cancelledDate && (
                    <>
                      <div className="flex flex-col">
                        <span className="text-app-muted text-[13px] mb-1">Ngày hủy</span>
                        <span className="font-medium text-danger">{record.cancelledDate}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-app-muted text-[13px] mb-1">Lý do hủy</span>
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
            <div className="text-app text-[13px] font-semibold uppercase tracking-tight">
              THÔNG TIN TÀI CHÍNH
            </div>
            <div className="p-4 rounded-xl border border-app-border flex flex-col gap-3 text-[13px]">
              <div className="flex justify-between items-center">
                <span className="text-app-muted">Tiền phòng / tháng</span>
                <span className="font-medium">{record.roomPrice.toLocaleString('vi-VN')} ₫</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-app-muted">Tiền cọc</span>
                <span className="font-medium">{record.deposit.toLocaleString('vi-VN')} ₫</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-app-border">
                <span className="text-app font-bold">Tổng thanh toán</span>
                <span className="font-semibold text-sm text-primary">
                  {record.totalAmount.toLocaleString('vi-VN')} ₫
                </span>
              </div>

              <div className="flex justify-between items-center mt-1">
                <span className="text-app-muted">Tình trạng thanh toán</span>
                <span
                  className={`inline-flex px-2 py-0.5 rounded text-[13px] font-medium ${
                    record.paymentStatus === 'completed'
                      ? 'bg-success/10 text-success'
                      : record.paymentStatus === 'pending'
                        ? 'bg-warning/10 text-warning'
                        : 'bg-surface-muted text-app-muted'
                  }`}
                >
                  {record.paymentStatus === 'completed'
                    ? 'Đã thanh toán'
                    : record.paymentStatus === 'pending'
                      ? 'Chờ thanh toán'
                      : 'Chưa phát sinh'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 p-4 bg-surface-muted border-t border-app-border flex justify-end items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-app-muted bg-surface border border-app-border hover:bg-surface-muted transition text-[13px] font-semibold shadow-sm"
          >
            Đóng
          </button>
          <button
            type="button"
            className="px-5 py-2 rounded-xl bg-primary text-on-primary flex justify-center items-center gap-2 hover:bg-primary transition text-[13px] font-semibold shadow-sm"
          >
            <Download size={14} />
            Tải hợp đồng
          </button>
        </div>
      </div>
    </div>
  )
}

export function RecordsPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [buildingFilter, setBuildingFilter] = useState('all')

  const [selectedRecord, setSelectedRecord] = useState<ResidencyRecord | null>(null)

  // Modals state
  const [activeModal, setActiveModal] = useState<RecordAction | null>(null)

  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10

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

  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const handleAction = (action: RecordAction) => {
    setActiveModal(action)
  }

  const handleConfirmAction = () => {
    notify(t('common.actionRecorded'), 'success')
    setActiveModal(null)
  }

  return (
    <div className="flex w-full h-full justify-start items-start overflow-hidden">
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

      <div className="flex-1 self-stretch flex flex-col justify-start items-start overflow-hidden">
        {/* Header */}
        <div className="self-stretch h-14 flex flex-col justify-start items-start shrink-0">
          <div className="self-stretch flex justify-between items-center">
            <div className="flex flex-col justify-start items-start gap-1">
              <h1 className="mt-0.5 text-[22px] font-semibold text-app">Quản lý Hồ sơ lưu trú</h1>
            </div>
            <div className="flex justify-start items-center gap-3">
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border border-app-border bg-surface px-4 py-2.5 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
              >
                <Download size={14} />
                Xuất dữ liệu
              </button>
            </div>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="self-stretch pb-4 flex justify-start items-stretch gap-4 shrink-0">
          <div className="flex-1 p-4 bg-surface rounded-xl shadow-sm border border-app-border flex justify-start items-start gap-4">
            <div className="w-12 h-12 bg-surface-muted text-app-muted rounded-xl flex justify-center items-center">
              <FileText size={24} />
            </div>
            <div className="flex-1 flex flex-col justify-start items-start gap-1">
              <div className="text-app-muted text-[13px] font-medium uppercase tracking-wide">
                Tổng hồ sơ
              </div>
              <div className="text-app text-[22px] font-semibold leading-none">
                {MOCK_RECORDS.length}
              </div>
            </div>
          </div>
          <div className="flex-1 p-4 bg-surface rounded-xl shadow-sm border border-success flex justify-start items-start gap-4">
            <div className="w-12 h-12 bg-success/10 text-success rounded-xl flex justify-center items-center">
              <CheckCircle size={24} />
            </div>
            <div className="flex flex-col justify-start items-start gap-1">
              <div className="text-success text-[13px] font-medium uppercase tracking-wide">
                Có hiệu lực
              </div>
              <div className="text-app text-[22px] font-semibold leading-none">
                {MOCK_RECORDS.filter((r) => r.status === 'active').length}
              </div>
            </div>
          </div>
          <div className="flex-1 p-4 bg-surface rounded-xl shadow-sm border border-warning flex justify-start items-start gap-4">
            <div className="w-12 h-12 bg-warning/10 text-warning rounded-xl flex justify-center items-center">
              <AlertCircle size={24} />
            </div>
            <div className="flex-1 flex flex-col justify-start items-start gap-1">
              <div className="text-warning text-[13px] font-medium uppercase tracking-wide">
                Chờ thanh toán
              </div>
              <div className="text-app text-[22px] font-semibold leading-none">
                {MOCK_RECORDS.filter((r) => r.status === 'pending_payment').length}
              </div>
            </div>
          </div>
          <div className="flex-1 p-4 bg-surface rounded-xl shadow-sm border border-primary flex justify-start items-start gap-4">
            <div className="w-12 h-12 bg-primary/10 text-primary rounded-xl flex justify-center items-center">
              <TrendingUp size={24} />
            </div>
            <div className="flex-1 flex flex-col justify-start items-start gap-1">
              <div className="text-primary text-[13px] font-medium uppercase tracking-wide">
                Tổng doanh thu dự kiến
              </div>
              <div className="text-app text-[22px] font-semibold leading-none mt-1">
                {MOCK_RECORDS.reduce((acc, curr) => acc + curr.totalAmount, 0).toLocaleString(
                  'vi-VN',
                )}{' '}
                ₫
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="self-stretch flex-1 bg-surface rounded-xl shadow-sm border border-app-border flex flex-col justify-start items-start min-h-0">
          {/* Filters */}
          <div className="flex shrink-0 items-center gap-3 border-b border-app-border px-4 py-3 w-full">
            <div className="relative flex-1 max-w-xs">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted"
              />
              <input
                type="text"
                placeholder="Tìm MSSV, Mã hồ sơ..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setCurrentPage(1)
                }}
                className="w-full rounded-xl border border-app-border bg-surface-muted py-2 pl-9 pr-3 text-[13px] text-app placeholder:text-app-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
              />
            </div>
            <div className="w-40">
              <Dropdown
                value={buildingFilter}
                onChange={(val) => {
                  setBuildingFilter(val)
                  setCurrentPage(1)
                }}
                options={[
                  { value: 'all', label: 'Tất cả tòa' },
                  { value: 'Tòa A', label: 'Tòa A' },
                  { value: 'Tòa B', label: 'Tòa B' },
                  { value: 'Tòa C', label: 'Tòa C' },
                ]}
              />
            </div>
            <div className="w-44">
              <Dropdown
                value={typeFilter}
                onChange={(val) => {
                  setTypeFilter(val)
                  setCurrentPage(1)
                }}
                options={[
                  { value: 'all', label: 'Tất cả loại hồ sơ' },
                  { value: 'new', label: 'Hồ sơ mới' },
                  { value: 'extension', label: 'Gia hạn' },
                  { value: 'room_transfer', label: 'Chuyển phòng' },
                  { value: 'bed_transfer', label: 'Chuyển giường' },
                ]}
              />
            </div>
            <div className="w-44">
              <Dropdown
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val)
                  setCurrentPage(1)
                }}
                options={[
                  { value: 'all', label: 'Tất cả trạng thái' },
                  { value: 'draft', label: 'Nháp' },
                  { value: 'pending_payment', label: 'Chờ thanh toán' },
                  { value: 'active', label: 'Có hiệu lực' },
                  { value: 'expired', label: 'Hết hiệu lực' },
                  { value: 'ended', label: 'Đã kết thúc' },
                  { value: 'cancelled', label: 'Đã hủy' },
                ]}
              />
            </div>
          </div>

          {/* Table */}
          <div className="self-stretch flex-1 flex flex-col justify-start items-start overflow-hidden w-full">
            <div className="self-stretch w-full overflow-x-auto overflow-y-auto">
              <table className="w-full min-w-[1000px] text-left text-[13px] whitespace-nowrap">
                <thead className="sticky top-0 z-10 bg-surface-muted border-b border-app-border">
                  <tr>
                    <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                      {t('common.sequenceNumber')}
                    </th>
                    <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                      MÃ HỒ SƠ
                    </th>
                    <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                      LOẠI
                    </th>
                    <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                      SINH VIÊN
                    </th>
                    <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase text-center">
                      VỊ TRÍ
                    </th>
                    <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase text-center">
                      THỜI GIAN
                    </th>
                    <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase text-center">
                      TRẠNG THÁI
                    </th>
                    <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase text-right">
                      TỔNG TIỀN
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-app-border">
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-app-muted">
                        Không tìm thấy hồ sơ nào.
                      </td>
                    </tr>
                  ) : (
                    paginated.map((r, index) => {
                      const isSelected = selectedRecord?.id === r.id
                      return (
                        <tr
                          key={r.id}
                          onClick={() => setSelectedRecord(r)}
                          className={`cursor-pointer transition hover:bg-surface-muted ${isSelected ? 'bg-primary/10' : ''}`}
                        >
                          <td data-column="index" className="px-5 py-3 text-center text-app-muted">
                            {(currentPage - 1) * PAGE_SIZE + index + 1}
                          </td>
                          <td className="px-5 py-3 font-semibold text-app">{r.contractCode}</td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex px-2.5 py-1 rounded-md text-[13px] font-semibold ${TYPE_MAP[r.recordType].cls}`}
                            >
                              {TYPE_MAP[r.recordType].label}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="font-semibold text-app">{r.studentName}</div>
                            <div className="text-[13px] text-app-muted">{r.studentId}</div>
                          </td>
                          <td className="px-5 py-3 text-center">
                            <div className="font-semibold text-app">
                              {r.roomCode} - {r.buildingName}
                            </div>
                            <div className="text-[13px] text-app-muted">{r.bedCode}</div>
                          </td>
                          <td className="px-5 py-3 text-center text-app-muted">
                            <div>
                              {r.startDate} <span className="text-app-muted">đến</span> {r.endDate}
                            </div>
                            <div className="text-[13px] text-app-muted">
                              ({r.durationMonths} tháng)
                            </div>
                          </td>
                          <td data-column="status" className="px-5 py-3 text-center">
                            <span
                              className={`status-badge text-[13px] ${STATUS_MAP[r.status].cls}`}
                            >
                              {STATUS_MAP[r.status].label}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-app">
                            {r.totalAmount.toLocaleString('vi-VN')} ₫
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="border-app-border bg-surface shrink-0 self-stretch border-t px-5 py-3">
            <Pagination
              currentPage={currentPage}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setCurrentPage}
            />
          </div>
        </div>
      </div>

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
