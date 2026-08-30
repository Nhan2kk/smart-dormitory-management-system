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
import { Dropdown } from '../../../common/components'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { MOCK_RECORDS } from '../mocks/records.mock'
import type { ResidencyRecord, RecordStatus, RecordType } from '../types/record.type'

import { CancelRecordModal } from '../components/modals/CancelRecordModal'
import { CheckoutModal } from '../components/modals/CheckoutModal'
import { ExtendRecordModal } from '../components/modals/ExtendRecordModal'
import { TransferBedModal } from '../components/modals/TransferBedModal'
import { TransferRoomModal } from '../components/modals/TransferRoomModal'

const STATUS_MAP: Record<RecordStatus, { label: string; cls: string }> = {
  draft: { label: 'Nháp', cls: 'bg-slate-100 text-slate-600' },
  pending_payment: { label: 'Chờ thanh toán', cls: 'bg-amber-100 text-amber-700' },
  active: { label: 'Có hiệu lực', cls: 'bg-emerald-100 text-emerald-700' },
  expired: { label: 'Hết hiệu lực', cls: 'bg-orange-100 text-orange-700' },
  ended: { label: 'Đã kết thúc', cls: 'bg-blue-100 text-blue-700' },
  cancelled: { label: 'Đã hủy', cls: 'bg-red-100 text-red-700' },
}

const TYPE_MAP: Record<RecordType, { label: string; cls: string }> = {
  new: { label: 'Mới', cls: 'bg-blue-100 text-blue-700' },
  extension: { label: 'Gia hạn', cls: 'bg-purple-100 text-purple-700' },
  room_transfer: { label: 'Chuyển phòng', cls: 'bg-orange-100 text-orange-700' },
  bed_transfer: { label: 'Chuyển giường', cls: 'bg-amber-100 text-amber-700' },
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="flex w-full max-w-3xl max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="shrink-0 p-5 border-b border-gray-200 flex justify-between items-center bg-slate-50">
          <div className="flex flex-col">
            <div className="text-gray-900 text-lg font-bold font-['Hanken_Grotesk'] leading-7 flex items-center gap-2">
              Chi tiết hồ sơ
              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-xs font-semibold">
                {record.contractCode}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex justify-center items-center text-slate-400 hover:text-slate-600 transition p-1 bg-white rounded-full shadow-sm border border-slate-200"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-5">
          {/* Action Toolbar */}
          <div className="flex gap-2 flex-wrap pb-4 border-b border-slate-100">
            {isActive && (
              <>
                <button
                  onClick={() => onAction('extend')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 transition"
                >
                  <RefreshCw size={14} /> Gia hạn
                </button>
                <button
                  onClick={() => onAction('transfer_room')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-50 text-purple-700 text-sm font-medium hover:bg-purple-100 transition"
                >
                  <ArrowRightLeft size={14} /> Chuyển phòng
                </button>
                <button
                  onClick={() => onAction('transfer_bed')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium hover:bg-emerald-100 transition"
                >
                  <ArrowRightLeft size={14} /> Chuyển giường
                </button>
                <button
                  onClick={() => onAction('checkout')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 text-sm font-medium hover:bg-orange-100 transition"
                >
                  <LogOut size={14} /> Trả phòng
                </button>
              </>
            )}
            {isDraftOrPending && (
              <button
                onClick={() => onAction('cancel')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100 transition"
              >
                <XCircle size={14} /> Hủy hồ sơ
              </button>
            )}
            {!isActive && !isDraftOrPending && (
              <div className="text-sm text-slate-500 italic">
                Hồ sơ đã {STATUS_MAP[record.status].label.toLowerCase()}, không thể thao tác thêm.
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-5">
            {/* THÔNG TIN SINH VIÊN */}
            <div className="flex flex-col gap-2">
              <div className="text-gray-900 text-xs font-bold font-['Hanken_Grotesk'] uppercase tracking-tight">
                THÔNG TIN SINH VIÊN
              </div>
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex justify-center items-center font-bold text-indigo-600">
                    {record.studentName.charAt(0)}
                  </div>
                  <div>
                    <div className="text-gray-900 font-bold">{record.studentName}</div>
                    <div className="text-gray-500 text-xs mt-0.5">{record.studentId}</div>
                  </div>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Lớp:</span>
                  <span className="font-medium">{record.className}</span>
                </div>
              </div>
            </div>

            {/* LỊCH SỬ CHUYỂN TIẾP */}
            <div className="flex flex-col gap-2">
              <div className="text-gray-900 text-xs font-bold font-['Hanken_Grotesk'] uppercase tracking-tight">
                THÔNG TIN CHUYỂN TIẾP
              </div>
              <div className="p-4 bg-orange-50/50 rounded-xl border border-orange-100/50 flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Loại hồ sơ:</span>
                  <span
                    className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold ${TYPE_MAP[record.recordType].cls}`}
                  >
                    {TYPE_MAP[record.recordType].label}
                  </span>
                </div>
                {record.oldLocation && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Từ phòng:</span>
                      <span className="font-medium">
                        {record.oldLocation.roomCode} ({record.oldLocation.buildingName})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Từ giường:</span>
                      <span className="font-medium">{record.oldLocation.bedCode}</span>
                    </div>
                  </>
                )}
                {!record.oldLocation && (
                  <div className="text-slate-400 italic text-center mt-2">
                    Không có dữ liệu chuyển tiếp
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* THÔNG TIN HỢP ĐỒNG */}
          <div className="flex flex-col gap-2">
            <div className="text-gray-900 text-xs font-bold font-['Hanken_Grotesk'] uppercase tracking-tight">
              THÔNG TIN LƯU TRÚ
            </div>
            <div className="p-4 rounded-xl border border-slate-200 flex flex-col gap-3 text-sm">
              <div className="grid grid-cols-2 gap-y-3">
                <div className="flex flex-col">
                  <span className="text-gray-500 text-xs mb-1">Tòa nhà</span>
                  <span className="font-medium">{record.buildingName}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-gray-500 text-xs mb-1">Phòng - Giường</span>
                  <span className="font-medium">
                    {record.roomCode} - {record.bedCode}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-gray-500 text-xs mb-1">Thời gian hợp đồng</span>
                  <span className="font-medium">
                    {record.startDate} tới {record.endDate} ({record.durationMonths} tháng)
                  </span>
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-gray-500 text-xs mb-1">Trạng thái</span>
                  <span
                    className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${STATUS_MAP[record.status].cls}`}
                  >
                    {STATUS_MAP[record.status].label}
                  </span>
                </div>
              </div>

              {(record.actualCheckoutDate || record.cancelledDate) && (
                <div className="mt-2 pt-3 border-t border-slate-100 grid grid-cols-2 gap-y-3">
                  {record.actualCheckoutDate && (
                    <>
                      <div className="flex flex-col">
                        <span className="text-gray-500 text-xs mb-1">Ngày trả phòng thực tế</span>
                        <span className="font-medium text-blue-700">
                          {record.actualCheckoutDate}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-500 text-xs mb-1">Lý do kết thúc</span>
                        <span className="font-medium">{record.endedReason || '—'}</span>
                      </div>
                    </>
                  )}
                  {record.cancelledDate && (
                    <>
                      <div className="flex flex-col">
                        <span className="text-gray-500 text-xs mb-1">Ngày hủy</span>
                        <span className="font-medium text-red-700">{record.cancelledDate}</span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-500 text-xs mb-1">Lý do hủy</span>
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
            <div className="text-gray-900 text-xs font-bold font-['Hanken_Grotesk'] uppercase tracking-tight">
              THÔNG TIN TÀI CHÍNH
            </div>
            <div className="p-4 rounded-xl border border-slate-200 flex flex-col gap-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Tiền phòng / tháng</span>
                <span className="font-medium">{record.roomPrice.toLocaleString('vi-VN')} ₫</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Tiền cọc</span>
                <span className="font-medium">{record.deposit.toLocaleString('vi-VN')} ₫</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <span className="text-gray-900 font-bold">Tổng thanh toán</span>
                <span className="font-bold text-lg text-blue-700">
                  {record.totalAmount.toLocaleString('vi-VN')} ₫
                </span>
              </div>

              <div className="flex justify-between items-center mt-1">
                <span className="text-gray-500">Tình trạng thanh toán</span>
                <span
                  className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${
                    record.paymentStatus === 'completed'
                      ? 'bg-emerald-100 text-emerald-700'
                      : record.paymentStatus === 'pending'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-slate-100 text-slate-600'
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

        <div className="shrink-0 p-4 bg-slate-50 border-t border-gray-200 flex justify-end items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-slate-600 bg-white border border-slate-300 hover:bg-slate-100 transition text-sm font-semibold shadow-sm"
          >
            Đóng
          </button>
          <button
            type="button"
            className="px-5 py-2 rounded-xl bg-slate-900 text-white flex justify-center items-center gap-2 hover:bg-slate-800 transition text-sm font-semibold shadow-sm"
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

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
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
              <div className="mt-0.5 text-[24px] font-extrabold text-slate-900">
                Quản lý Hồ sơ lưu trú
              </div>
            </div>
            <div className="flex justify-start items-center gap-3">
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <Download size={14} />
                Xuất dữ liệu
              </button>
            </div>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="self-stretch pb-4 flex justify-start items-stretch gap-4 shrink-0">
          <div className="flex-1 p-4 bg-white rounded-2xl shadow-sm border border-slate-100 flex justify-start items-start gap-4">
            <div className="w-12 h-12 bg-slate-50 text-slate-500 rounded-xl flex justify-center items-center">
              <FileText size={24} />
            </div>
            <div className="flex-1 flex flex-col justify-start items-start gap-1">
              <div className="text-gray-500 text-xs font-medium uppercase tracking-wide">
                Tổng hồ sơ
              </div>
              <div className="text-gray-900 text-2xl font-bold leading-none">
                {MOCK_RECORDS.length}
              </div>
            </div>
          </div>
          <div className="flex-1 p-4 bg-white rounded-2xl shadow-sm border border-emerald-100 flex justify-start items-start gap-4">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex justify-center items-center">
              <CheckCircle size={24} />
            </div>
            <div className="flex flex-col justify-start items-start gap-1">
              <div className="text-emerald-700 text-xs font-medium uppercase tracking-wide">
                Có hiệu lực
              </div>
              <div className="text-gray-900 text-2xl font-bold leading-none">
                {MOCK_RECORDS.filter((r) => r.status === 'active').length}
              </div>
            </div>
          </div>
          <div className="flex-1 p-4 bg-white rounded-2xl shadow-sm border border-amber-100 flex justify-start items-start gap-4">
            <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex justify-center items-center">
              <AlertCircle size={24} />
            </div>
            <div className="flex-1 flex flex-col justify-start items-start gap-1">
              <div className="text-amber-700 text-xs font-medium uppercase tracking-wide">
                Chờ thanh toán
              </div>
              <div className="text-gray-900 text-2xl font-bold leading-none">
                {MOCK_RECORDS.filter((r) => r.status === 'pending_payment').length}
              </div>
            </div>
          </div>
          <div className="flex-1 p-4 bg-white rounded-2xl shadow-sm border border-blue-100 flex justify-start items-start gap-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex justify-center items-center">
              <TrendingUp size={24} />
            </div>
            <div className="flex-1 flex flex-col justify-start items-start gap-1">
              <div className="text-blue-700 text-xs font-medium uppercase tracking-wide">
                Tổng doanh thu dự kiến
              </div>
              <div className="text-gray-900 text-xl font-bold leading-none mt-1">
                {MOCK_RECORDS.reduce((acc, curr) => acc + curr.totalAmount, 0).toLocaleString(
                  'vi-VN',
                )}{' '}
                ₫
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="self-stretch flex-1 bg-white rounded-2xl shadow-sm border border-gray-200 flex flex-col justify-start items-start min-h-0">
          {/* Filters */}
          <div className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-4 py-3 w-full">
            <div className="relative flex-1 max-w-xs">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Tìm MSSV, Mã hồ sơ..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setCurrentPage(1)
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-700 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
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
              <table className="w-full min-w-[1000px] text-left text-sm whitespace-nowrap">
                <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                      MÃ HỒ SƠ
                    </th>
                    <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                      LOẠI
                    </th>
                    <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                      SINH VIÊN
                    </th>
                    <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase text-center">
                      VỊ TRÍ
                    </th>
                    <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase text-center">
                      THỜI GIAN
                    </th>
                    <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase text-center">
                      TRẠNG THÁI
                    </th>
                    <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase text-right">
                      TỔNG TIỀN
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        Không tìm thấy hồ sơ nào.
                      </td>
                    </tr>
                  ) : (
                    paginated.map((r) => {
                      const isSelected = selectedRecord?.id === r.id
                      return (
                        <tr
                          key={r.id}
                          onClick={() => setSelectedRecord(r)}
                          className={`cursor-pointer transition hover:bg-slate-50 ${isSelected ? 'bg-indigo-50/40' : ''}`}
                        >
                          <td className="px-5 py-3 font-semibold text-slate-900">
                            {r.contractCode}
                          </td>
                          <td className="px-5 py-3">
                            <span
                              className={`inline-flex px-2.5 py-1 rounded-md text-xs font-semibold ${TYPE_MAP[r.recordType].cls}`}
                            >
                              {TYPE_MAP[r.recordType].label}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div className="font-semibold text-slate-900">{r.studentName}</div>
                            <div className="text-xs text-slate-500">{r.studentId}</div>
                          </td>
                          <td className="px-5 py-3 text-center">
                            <div className="font-semibold text-slate-700">
                              {r.roomCode} - {r.buildingName}
                            </div>
                            <div className="text-xs text-slate-500">{r.bedCode}</div>
                          </td>
                          <td className="px-5 py-3 text-center text-slate-600">
                            <div>
                              {r.startDate} <span className="text-slate-400">đến</span> {r.endDate}
                            </div>
                            <div className="text-xs text-slate-400">({r.durationMonths} tháng)</div>
                          </td>
                          <td className="px-5 py-3 text-center">
                            <span
                              className={`inline-flex px-2.5 py-1 rounded-md text-xs font-semibold ${STATUS_MAP[r.status].cls}`}
                            >
                              {STATUS_MAP[r.status].label}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-slate-900">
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="self-stretch px-5 py-3 border-t border-slate-200 flex justify-between items-center bg-white shrink-0">
              <div className="flex gap-1.5">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentPage(i + 1)}
                    className={`w-8 h-8 flex justify-center items-center rounded-lg text-sm font-bold transition ${
                      currentPage === i + 1
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <div className="text-slate-500 text-sm font-medium">
                Hiển thị {(currentPage - 1) * PAGE_SIZE + 1} -{' '}
                {Math.min(currentPage * PAGE_SIZE, filtered.length)} / {filtered.length}
              </div>
            </div>
          )}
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
