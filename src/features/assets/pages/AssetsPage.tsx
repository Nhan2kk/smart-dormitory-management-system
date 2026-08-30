import { Search, Plus, X, Download } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Dropdown } from '../../../common/components'
import { MOCK_ASSETS, MOCK_BEDS } from '../mocks/assets.mock'
import type {
  AssetRecord,
  BedRecord,
  AssetStatus,
  AssetCondition,
  BedStatus,
  BedType,
} from '../types/asset.type'

const CONDITION_MAP: Record<AssetCondition, { label: string; cls: string }> = {
  good: { label: 'Tốt', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  damaged: { label: 'Hư hỏng', cls: 'bg-red-50 text-red-700 ring-1 ring-red-200' },
  maintenance: { label: 'Đang sửa chữa', cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
}

const STATUS_MAP: Record<AssetStatus, { label: string; cls: string }> = {
  active: { label: 'Hoạt động', cls: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  inactive: { label: 'Ngừng sử dụng', cls: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
}

const BED_STATUS_MAP: Record<BedStatus, { label: string; cls: string }> = {
  empty: { label: 'Trống', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  occupied: { label: 'Đang sử dụng', cls: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' },
  reserved: { label: 'Đã đặt trước', cls: 'bg-purple-50 text-purple-700 ring-1 ring-purple-200' },
  maintenance: { label: 'Bảo trì', cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' },
  inactive: { label: 'Ngừng sử dụng', cls: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200' },
}

// ─── Modal Chi Tiết Tài Sản ──────────────────────────────────────────────────
function AssetModal({ asset, onClose }: { asset: AssetRecord; onClose: () => void }) {
  const [condition, setCondition] = useState<AssetCondition>(asset.condition)
  const [status, setStatus] = useState<AssetStatus>(asset.status)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">Chi tiết tài sản</h2>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">Mã tài sản</span>
              <span className="text-sm font-semibold text-slate-900">{asset.code}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">Tên tài sản</span>
              <span className="text-sm font-semibold text-slate-900">{asset.name}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">Vị trí</span>
              <span className="text-sm font-semibold text-slate-900">
                {asset.buildingName} - {asset.floorName} - {asset.roomCode}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-slate-500">Ngày đưa vào SD</span>
              <span className="text-sm font-semibold text-slate-900">{asset.inUseDate}</span>
            </div>
          </div>

          <div className="h-px bg-slate-100 my-2" />

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Tình trạng</label>
              <Dropdown
                value={condition}
                onChange={(v) => setCondition(v as AssetCondition)}
                options={[
                  { value: 'good', label: 'Tốt' },
                  { value: 'damaged', label: 'Hư hỏng' },
                  { value: 'maintenance', label: 'Đang sửa chữa' },
                ]}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600">Trạng thái</label>
              <Dropdown
                value={status}
                onChange={(v) => setStatus(v as AssetStatus)}
                options={[
                  { value: 'active', label: 'Hoạt động' },
                  { value: 'inactive', label: 'Ngừng sử dụng' },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
          >
            Hủy bỏ
          </button>
          <button className="rounded-xl bg-slate-900 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition">
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Modal Chi Tiết Giường ───────────────────────────────────────────────────
function BedModal({ bed, onClose }: { bed: BedRecord; onClose: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [tab, setTab] = useState<'info' | 'history'>('info')
  const [bedStatus, setBedStatus] = useState<BedStatus>(bed.bedStatus)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="shrink-0 flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-slate-900">Chi tiết giường: {bed.bedCode}</h2>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${BED_STATUS_MAP[bed.bedStatus].cls}`}
            >
              {BED_STATUS_MAP[bed.bedStatus].label}
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex px-6 border-b border-slate-100 bg-slate-50/50 shrink-0 gap-4">
          <button
            onClick={() => setTab('info')}
            className={`py-3 text-sm font-medium border-b-2 transition ${tab === 'info' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            Thông tin chung
          </button>
          <button
            onClick={() => setTab('history')}
            className={`py-3 text-sm font-medium border-b-2 transition ${tab === 'history' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          >
            Lịch sử & Bảo trì
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-5">
          {tab === 'info' && (
            <>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-3">
                <h3 className="text-sm font-bold text-slate-700 uppercase">Vị trí & Phân loại</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-slate-500">Mã tài sản gốc</span>
                    <span className="text-sm font-semibold text-slate-900">{bed.code}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-slate-500">Vị trí phòng</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {bed.buildingName} - {bed.floorName} - {bed.roomCode}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-slate-500">Loại giường</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {bed.bedType === 'bunk' ? 'Giường tầng' : 'Giường đơn'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-slate-500">Vị trí cụ thể</span>
                    <span className="text-sm font-semibold text-slate-900">
                      {bed.position}{' '}
                      {bed.bedType === 'bunk'
                        ? `(Tầng ${bed.bedLevel === 'top' ? 'trên' : 'dưới'})`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/50 flex flex-col gap-3">
                <h3 className="text-sm font-bold text-blue-800 uppercase">Người đang sử dụng</h3>
                {bed.currentStudentId ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600">
                        {bed.currentStudentName?.charAt(0)}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900">
                          {bed.currentStudentName}
                        </span>
                        <span className="text-xs text-slate-500">
                          MSSV: {bed.currentStudentId} | HSLT: {bed.recordId}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-xs text-slate-500">Thời gian</span>
                      <span className="text-sm font-medium text-slate-700">
                        {bed.startDate} đến {bed.endDate}
                      </span>
                    </div>
                  </div>
                ) : (
                  <span className="text-sm text-slate-500 italic">Hiện không có người sử dụng</span>
                )}
              </div>

              <div className="flex flex-col gap-1.5 w-1/2">
                <label className="text-xs font-semibold text-slate-600">
                  Cập nhật trạng thái giường
                </label>
                <Dropdown
                  value={bedStatus}
                  onChange={(v) => setBedStatus(v as BedStatus)}
                  placement="top"
                  options={[
                    { value: 'empty', label: 'Trống' },
                    { value: 'maintenance', label: 'Bảo trì' },
                    { value: 'inactive', label: 'Ngừng sử dụng' },
                  ]}
                />
              </div>
            </>
          )}

          {tab === 'history' && (
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-slate-700 uppercase">
                  Lịch sử sử dụng (Gần đây)
                </h3>
                {bed.studentHistory.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {bed.studentHistory.map((h) => (
                      <div
                        key={h.id}
                        className="flex justify-between items-center p-3 rounded-lg border border-slate-100 bg-slate-50"
                      >
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-slate-900">
                            {h.studentName} ({h.studentId})
                          </span>
                        </div>
                        <span className="text-xs text-slate-500">
                          {h.startDate} - {h.endDate || 'Nay'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm text-slate-500 italic">Chưa có dữ liệu</span>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-slate-700 uppercase">
                  Lịch sử bảo trì & Sửa chữa
                </h3>
                {bed.maintenanceHistory.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {bed.maintenanceHistory.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-col gap-1 p-3 rounded-lg border border-amber-100 bg-amber-50/30"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-semibold text-slate-900">
                            {m.description}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${m.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}
                          >
                            {m.status === 'completed' ? 'Hoàn thành' : 'Đang xử lý'}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500">{m.date}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm text-slate-500 italic">Chưa có dữ liệu</span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-6 py-4">
          <button
            className="text-sm text-red-600 font-medium hover:text-red-700 transition"
            onClick={() => notify(t('common.cannotDeleteBedHistory'), 'error')}
          >
            Xóa giường
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              Hủy bỏ
            </button>
            <button className="rounded-xl bg-slate-900 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition">
              Lưu thay đổi
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Modal Khai Báo Tài Sản ───────────────────────────────────────────────────
function AddAssetModal({ onClose }: { onClose: () => void }) {
  const [assetType, setAssetType] = useState<'asset' | 'bed'>('asset')
  const [bedType, setBedType] = useState<BedType>('single')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900">Khai báo tài sản mới</h2>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-6">
          {/* Thông tin cơ bản */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-bold text-slate-900">Thông tin cơ bản</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Mã tài sản <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: TS-A-101-01"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Tên tài sản <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: Máy lạnh Panasonic"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">Phân loại</label>
                <Dropdown
                  value={assetType}
                  onChange={(v) => setAssetType(v as 'asset' | 'bed')}
                  options={[
                    { value: 'asset', label: 'Tài sản chung' },
                    { value: 'bed', label: 'Giường' },
                  ]}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">Tình trạng</label>
                <Dropdown
                  value={'good'}
                  onChange={() => {}}
                  options={[
                    { value: 'good', label: 'Tốt' },
                    { value: 'damaged', label: 'Hư hỏng' },
                    { value: 'maintenance', label: 'Đang sửa chữa' },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-100" />

          {/* Vị trí */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-bold text-slate-900">Vị trí lắp đặt</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">Tòa nhà</label>
                <Dropdown
                  value={'A'}
                  onChange={() => {}}
                  placement="top"
                  options={[{ value: 'A', label: 'Tòa A' }]}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">Tầng</label>
                <Dropdown
                  value={'F1'}
                  onChange={() => {}}
                  placement="top"
                  options={[{ value: 'F1', label: 'Tầng 1' }]}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-700">Phòng</label>
                <Dropdown
                  value={'101'}
                  onChange={() => {}}
                  placement="top"
                  options={[{ value: '101', label: 'A-101' }]}
                />
              </div>
            </div>
          </div>

          {/* Thông tin Giường */}
          {assetType === 'bed' && (
            <>
              <div className="h-px bg-slate-100" />
              <div className="flex flex-col gap-4">
                <h3 className="text-sm font-bold text-slate-900">Thông tin Giường</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Mã / Số hiệu giường <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="VD: G01"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700">Loại giường</label>
                    <Dropdown
                      value={bedType}
                      onChange={(v) => setBedType(v as BedType)}
                      placement="top"
                      options={[
                        { value: 'single', label: 'Giường đơn' },
                        { value: 'bunk', label: 'Giường tầng' },
                      ]}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Vị trí cụ thể trong phòng
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Góc trái, gần cửa sổ"
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>
                  {bedType === 'bunk' && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-slate-700">Vị trí tầng</label>
                      <Dropdown
                        value={'bottom'}
                        onChange={() => {}}
                        placement="top"
                        options={[
                          { value: 'bottom', label: 'Tầng dưới' },
                          { value: 'top', label: 'Tầng trên' },
                        ]}
                      />
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/50 px-6 py-4">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
          >
            Hủy bỏ
          </button>
          <button className="rounded-xl bg-slate-900 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition">
            Lưu tài sản
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Trang Quản Lý Tài Sản ───────────────────────────────────────────────────
export function AssetsPage() {
  const [activeTab, setActiveTab] = useState<'all' | 'beds'>('all')
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState<AssetRecord | null>(null)
  const [selectedBed, setSelectedBed] = useState<BedRecord | null>(null)

  const filteredAssets = MOCK_ASSETS.filter((a) => {
    if (
      search &&
      !a.name.toLowerCase().includes(search.toLowerCase()) &&
      !a.code.toLowerCase().includes(search.toLowerCase())
    )
      return false
    if (buildingFilter !== 'all' && a.buildingName !== buildingFilter) return false
    return true
  })

  const filteredBeds = MOCK_BEDS.filter((b) => {
    if (
      search &&
      !b.bedCode.toLowerCase().includes(search.toLowerCase()) &&
      !b.code.toLowerCase().includes(search.toLowerCase())
    )
      return false
    if (buildingFilter !== 'all' && b.buildingName !== buildingFilter) return false
    return true
  })

  return (
    <div className="flex w-full h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="shrink-0 h-14 flex items-center justify-between">
        <h1 className="text-[24px] font-extrabold text-slate-900">Quản lý tài sản phòng</h1>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
            <Download size={16} /> Xuất dữ liệu
          </button>
          <button
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-700 transition"
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus size={16} /> Khai báo tài sản
          </button>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="shrink-0 flex items-center justify-between border-b border-slate-200 pb-4 mt-2">
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab('all')}
            className={`text-sm font-bold relative pb-4 -mb-4 transition ${activeTab === 'all' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Tất cả tài sản chung
            {activeTab === 'all' && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-slate-900 rounded-t" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('beds')}
            className={`text-sm font-bold relative pb-4 -mb-4 transition ${activeTab === 'beds' ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Quản lý giường
            {activeTab === 'beds' && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-slate-900 rounded-t" />
            )}
          </button>
        </div>

        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
            <input
              type="text"
              placeholder="Tìm mã hoặc tên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
            />
          </div>
          <Dropdown
            value={buildingFilter}
            onChange={setBuildingFilter}
            options={[
              { value: 'all', label: 'Tất cả tòa' },
              { value: 'Tòa A', label: 'Tòa A' },
              { value: 'Tòa B', label: 'Tòa B' },
            ]}
          />
        </div>
      </div>

      {/* Tables */}
      <div className="flex-1 overflow-hidden flex flex-col mt-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
        {activeTab === 'all' && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="sticky top-0 bg-slate-50/90 backdrop-blur z-10 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Mã tài sản
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Tên tài sản
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Loại
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Vị trí
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Tình trạng
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Trạng thái
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAssets.map((asset) => (
                  <tr
                    key={asset.id}
                    className="hover:bg-slate-50 cursor-pointer transition"
                    onClick={() => setSelectedAsset(asset)}
                  >
                    <td className="px-5 py-3 font-medium text-slate-900">{asset.code}</td>
                    <td className="px-5 py-3 text-slate-700">{asset.name}</td>
                    <td className="px-5 py-3 text-slate-500">{asset.type}</td>
                    <td className="px-5 py-3 text-slate-700">
                      {asset.buildingName} - {asset.roomCode}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium ${CONDITION_MAP[asset.condition].cls}`}
                      >
                        {CONDITION_MAP[asset.condition].label}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium ${STATUS_MAP[asset.status].cls}`}
                      >
                        {STATUS_MAP[asset.status].label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'beds' && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="sticky top-0 bg-slate-50/90 backdrop-blur z-10 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Mã giường
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Vị trí phòng
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Loại giường
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Sinh viên đang dùng
                  </th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wide uppercase">
                    Trạng thái
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBeds.map((bed) => (
                  <tr
                    key={bed.id}
                    className="hover:bg-slate-50 cursor-pointer transition"
                    onClick={() => setSelectedBed(bed)}
                  >
                    <td className="px-5 py-3 font-bold text-slate-900">{bed.bedCode}</td>
                    <td className="px-5 py-3 text-slate-700">
                      {bed.buildingName} - {bed.roomCode}
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {bed.bedType === 'bunk'
                        ? `Tầng ${bed.bedLevel === 'top' ? 'trên' : 'dưới'}`
                        : 'Giường đơn'}
                    </td>
                    <td className="px-5 py-3">
                      {bed.currentStudentName ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600 text-[10px]">
                            {bed.currentStudentName.charAt(0)}
                          </div>
                          <span className="font-medium text-slate-900">
                            {bed.currentStudentName}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Trống</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium ${BED_STATUS_MAP[bed.bedStatus].cls}`}
                      >
                        {BED_STATUS_MAP[bed.bedStatus].label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAddModalOpen && <AddAssetModal onClose={() => setIsAddModalOpen(false)} />}
      {selectedAsset && <AssetModal asset={selectedAsset} onClose={() => setSelectedAsset(null)} />}
      {selectedBed && <BedModal bed={selectedBed} onClose={() => setSelectedBed(null)} />}
    </div>
  )
}
