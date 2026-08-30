import { Search, Plus, X, Download } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Dropdown, Pagination } from '../../../common/components'
import { MOCK_ASSETS, MOCK_BEDS } from '../../../mocks/assets.mock'
import type {
  AssetRecord,
  BedRecord,
  AssetStatus,
  AssetCondition,
  BedStatus,
  BedType,
} from '../../../common/types/asset.type'

const CONDITION_MAP: Record<AssetCondition, { label: string; cls: string }> = {
  good: { label: 'Tốt', cls: 'bg-success/10 text-success ring-1 ring-success/30' },
  damaged: { label: 'Hư hỏng', cls: 'bg-danger/10 text-danger ring-1 ring-danger/30' },
  maintenance: { label: 'Đang sửa chữa', cls: 'bg-warning/10 text-warning ring-1 ring-warning/30' },
}

const STATUS_MAP: Record<AssetStatus, { label: string; cls: string }> = {
  active: { label: 'Hoạt động', cls: 'bg-primary/10 text-primary ring-1 ring-primary/30' },
  inactive: { label: 'Ngừng sử dụng', cls: 'bg-surface-muted text-app ring-1 ring-app-border' },
}

const BED_STATUS_MAP: Record<BedStatus, { label: string; cls: string }> = {
  empty: { label: 'Trống', cls: 'bg-success/10 text-success ring-1 ring-success/30' },
  occupied: { label: 'Đang sử dụng', cls: 'bg-primary/10 text-primary ring-1 ring-primary/30' },
  reserved: { label: 'Đã đặt trước', cls: 'bg-accent/10 text-accent ring-1 ring-accent/30' },
  maintenance: { label: 'Bảo trì', cls: 'bg-warning/10 text-warning ring-1 ring-warning/30' },
  inactive: { label: 'Ngừng sử dụng', cls: 'bg-surface-muted text-app ring-1 ring-app-border' },
}

const PAGE_SIZE = 10

// ─── Modal Chi Tiết Tài Sản ──────────────────────────────────────────────────
function AssetModal({ asset, onClose }: { asset: AssetRecord; onClose: () => void }) {
  const [condition, setCondition] = useState<AssetCondition>(asset.condition)
  const [status, setStatus] = useState<AssetStatus>(asset.status)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
          <h2 className="text-sm font-semibold text-app">Chi tiết tài sản</h2>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-app-muted hover:bg-surface-muted hover:text-app-muted transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-app-muted">Mã tài sản</span>
              <span className="text-[13px] font-semibold text-app">{asset.code}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-app-muted">Tên tài sản</span>
              <span className="text-[13px] font-semibold text-app">{asset.name}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-app-muted">Vị trí</span>
              <span className="text-[13px] font-semibold text-app">
                {asset.buildingName} - {asset.floorName} - {asset.roomCode}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-app-muted">Ngày đưa vào SD</span>
              <span className="text-[13px] font-semibold text-app">{asset.inUseDate}</span>
            </div>
          </div>

          <div className="h-px bg-surface-muted my-2" />

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-app-muted">Tình trạng</label>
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
              <label className="text-[13px] font-semibold text-app-muted">Trạng thái</label>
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

        <div className="flex items-center justify-end gap-3 border-t border-app-border bg-surface-muted px-5 py-4">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-[13px] font-medium text-app-muted hover:bg-surface-muted transition"
          >
            Hủy bỏ
          </button>
          <button className="rounded-xl bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition">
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
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="shrink-0 flex items-center justify-between border-b border-app-border px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-semibold text-app">Chi tiết giường: {bed.bedCode}</h2>
            <span
              className={`px-2 py-0.5 rounded text-[13px] font-semibold ${BED_STATUS_MAP[bed.bedStatus].cls}`}
            >
              {BED_STATUS_MAP[bed.bedStatus].label}
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-app-muted hover:bg-surface-muted hover:text-app-muted transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex px-5 border-b border-app-border bg-surface-muted shrink-0 gap-4">
          <button
            onClick={() => setTab('info')}
            className={`py-3 text-[13px] font-medium border-b-2 transition ${tab === 'info' ? 'border-app-border text-app' : 'border-transparent text-app-muted hover:text-app'}`}
          >
            Thông tin chung
          </button>
          <button
            onClick={() => setTab('history')}
            className={`py-3 text-[13px] font-medium border-b-2 transition ${tab === 'history' ? 'border-app-border text-app' : 'border-transparent text-app-muted hover:text-app'}`}
          >
            Lịch sử & Bảo trì
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5">
          {tab === 'info' && (
            <>
              <div className="p-4 rounded-xl bg-surface-muted border border-app-border flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-app">Vị trí & Phân loại</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-app-muted">Mã tài sản gốc</span>
                    <span className="text-[13px] font-semibold text-app">{bed.code}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-app-muted">Vị trí phòng</span>
                    <span className="text-[13px] font-semibold text-app">
                      {bed.buildingName} - {bed.floorName} - {bed.roomCode}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-app-muted">Loại giường</span>
                    <span className="text-[13px] font-semibold text-app">
                      {bed.bedType === 'bunk' ? 'Giường tầng' : 'Giường đơn'}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-app-muted">Vị trí cụ thể</span>
                    <span className="text-[13px] font-semibold text-app">
                      {bed.position}{' '}
                      {bed.bedType === 'bunk'
                        ? `(Tầng ${bed.bedLevel === 'top' ? 'trên' : 'dưới'})`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-primary bg-primary/10 flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-primary">Người đang sử dụng</h3>
                {bed.currentStudentId ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                        {bed.currentStudentName?.charAt(0)}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[13px] font-bold text-app">
                          {bed.currentStudentName}
                        </span>
                        <span className="text-[13px] text-app-muted">
                          MSSV: {bed.currentStudentId} | HSLT: {bed.recordId}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[13px] text-app-muted">Thời gian</span>
                      <span className="text-[13px] font-medium text-app">
                        {bed.startDate} đến {bed.endDate}
                      </span>
                    </div>
                  </div>
                ) : (
                  <span className="text-[13px] text-app-muted italic">
                    Hiện không có người sử dụng
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5 w-1/2">
                <label className="text-[13px] font-semibold text-app-muted">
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
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-app">Lịch sử sử dụng (Gần đây)</h3>
                {bed.studentHistory.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {bed.studentHistory.map((h) => (
                      <div
                        key={h.id}
                        className="flex justify-between items-center p-3 rounded-lg border border-app-border bg-surface-muted"
                      >
                        <div className="flex flex-col">
                          <span className="text-[13px] font-semibold text-app">
                            {h.studentName} ({h.studentId})
                          </span>
                        </div>
                        <span className="text-[13px] text-app-muted">
                          {h.startDate} - {h.endDate || 'Nay'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-[13px] text-app-muted italic">Chưa có dữ liệu</span>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-app">Lịch sử bảo trì & Sửa chữa</h3>
                {bed.maintenanceHistory.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {bed.maintenanceHistory.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-col gap-1 p-3 rounded-lg border border-warning bg-warning/10"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-[13px] font-semibold text-app">
                            {m.description}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[13px] font-bold uppercase ${m.status === 'completed' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'}`}
                          >
                            {m.status === 'completed' ? 'Hoàn thành' : 'Đang xử lý'}
                          </span>
                        </div>
                        <span className="text-[13px] text-app-muted">{m.date}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-[13px] text-app-muted italic">Chưa có dữ liệu</span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 flex items-center justify-between border-t border-app-border bg-surface-muted px-5 py-4">
          <button
            className="text-[13px] text-danger font-medium hover:text-danger transition"
            onClick={() => notify(t('common.cannotDeleteBedHistory'), 'error')}
          >
            Xóa giường
          </button>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-[13px] font-medium text-app-muted hover:bg-surface-muted transition"
            >
              Hủy bỏ
            </button>
            <button className="rounded-xl bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition">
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
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
          <h2 className="text-sm font-semibold text-app">Khai báo tài sản mới</h2>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-app-muted hover:bg-surface-muted hover:text-app-muted transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5">
          {/* Thông tin cơ bản */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-app">Thông tin cơ bản</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  Mã tài sản <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: TS-A-101-01"
                  className="w-full rounded-xl border border-app-border px-3 py-2 text-[13px] text-app focus:border-app-border focus:outline-none focus:ring-1 focus:ring-app-border"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  Tên tài sản <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: Máy lạnh Panasonic"
                  className="w-full rounded-xl border border-app-border px-3 py-2 text-[13px] text-app focus:border-app-border focus:outline-none focus:ring-1 focus:ring-app-border"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">Phân loại</label>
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
                <label className="text-[13px] font-semibold text-app">Tình trạng</label>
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

          <div className="h-px bg-surface-muted" />

          {/* Vị trí */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-app">Vị trí lắp đặt</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">Tòa nhà</label>
                <Dropdown
                  value={'A'}
                  onChange={() => {}}
                  placement="top"
                  options={[{ value: 'A', label: 'Tòa A' }]}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">Tầng</label>
                <Dropdown
                  value={'F1'}
                  onChange={() => {}}
                  placement="top"
                  options={[{ value: 'F1', label: 'Tầng 1' }]}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">Phòng</label>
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
              <div className="h-px bg-surface-muted" />
              <div className="flex flex-col gap-4">
                <h3 className="text-sm font-semibold text-app">Thông tin Giường</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app">
                      Mã / Số hiệu giường <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="VD: G01"
                      className="w-full rounded-xl border border-app-border px-3 py-2 text-[13px] text-app focus:border-app-border focus:outline-none focus:ring-1 focus:ring-app-border"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app">Loại giường</label>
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
                    <label className="text-[13px] font-semibold text-app">
                      Vị trí cụ thể trong phòng
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Góc trái, gần cửa sổ"
                      className="w-full rounded-xl border border-app-border px-3 py-2 text-[13px] text-app focus:border-app-border focus:outline-none focus:ring-1 focus:ring-app-border"
                    />
                  </div>
                  {bedType === 'bunk' && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[13px] font-semibold text-app">Vị trí tầng</label>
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

        <div className="flex items-center justify-end gap-3 border-t border-app-border bg-surface-muted px-5 py-4">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-[13px] font-medium text-app-muted hover:bg-surface-muted transition"
          >
            Hủy bỏ
          </button>
          <button className="rounded-xl bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition">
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
  const [currentPage, setCurrentPage] = useState(1)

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

  const activeItems = activeTab === 'all' ? filteredAssets : filteredBeds
  const safePage = Math.min(currentPage, Math.max(1, Math.ceil(activeItems.length / PAGE_SIZE)))
  const pageStart = (safePage - 1) * PAGE_SIZE
  const paginatedAssets = filteredAssets.slice(pageStart, pageStart + PAGE_SIZE)
  const paginatedBeds = filteredBeds.slice(pageStart, pageStart + PAGE_SIZE)

  return (
    <div className="flex w-full h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="shrink-0 h-14 flex items-center justify-between">
        <h1 className="text-[22px] font-semibold text-app">Quản lý tài sản phòng</h1>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 rounded-xl border border-app-border bg-surface px-4 py-2 text-[13px] font-medium text-app-muted hover:bg-surface-muted transition">
            <Download size={16} /> Xuất dữ liệu
          </button>
          <button
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition"
            onClick={() => setIsAddModalOpen(true)}
          >
            <Plus size={16} /> Khai báo tài sản
          </button>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="shrink-0 flex items-center justify-between border-b border-app-border pb-4 mt-2">
        <div className="flex gap-5">
          <button
            onClick={() => {
              setActiveTab('all')
              setCurrentPage(1)
            }}
            className={`text-[13px] font-bold relative pb-4 -mb-4 transition ${activeTab === 'all' ? 'text-app' : 'text-app-muted hover:text-app'}`}
          >
            Tất cả tài sản chung
            {activeTab === 'all' && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-t" />
            )}
          </button>
          <button
            onClick={() => {
              setActiveTab('beds')
              setCurrentPage(1)
            }}
            className={`text-[13px] font-bold relative pb-4 -mb-4 transition ${activeTab === 'beds' ? 'text-app' : 'text-app-muted hover:text-app'}`}
          >
            Quản lý giường
            {activeTab === 'beds' && (
              <div className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-t" />
            )}
          </button>
        </div>

        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted" size={14} />
            <input
              type="text"
              placeholder="Tìm mã hoặc tên..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              className="w-64 rounded-xl border border-app-border bg-surface py-2 pl-9 pr-3 text-[13px] text-app focus:outline-none focus:ring-2 focus:ring-app-border"
            />
          </div>
          <Dropdown
            value={buildingFilter}
            onChange={(value) => {
              setBuildingFilter(value)
              setCurrentPage(1)
            }}
            options={[
              { value: 'all', label: 'Tất cả tòa' },
              { value: 'Tòa A', label: 'Tòa A' },
              { value: 'Tòa B', label: 'Tòa B' },
            ]}
          />
        </div>
      </div>

      {/* Tables */}
      <div className="flex-1 overflow-hidden flex flex-col mt-4 bg-surface rounded-xl border border-app-border shadow-sm">
        {activeTab === 'all' && (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-[13px] whitespace-nowrap">
              <thead className="sticky top-0 bg-surface-muted backdrop-blur z-10 border-b border-app-border">
                <tr>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Mã tài sản
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Tên tài sản
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Loại
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Vị trí
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Tình trạng
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Trạng thái
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border">
                {paginatedAssets.map((asset) => (
                  <tr
                    key={asset.id}
                    className="hover:bg-surface-muted cursor-pointer transition"
                    onClick={() => setSelectedAsset(asset)}
                  >
                    <td className="px-5 py-3 font-medium text-app">{asset.code}</td>
                    <td className="px-5 py-3 text-app">{asset.name}</td>
                    <td className="px-5 py-3 text-app-muted">{asset.type}</td>
                    <td className="px-5 py-3 text-app">
                      {asset.buildingName} - {asset.roomCode}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[13px] font-medium ${CONDITION_MAP[asset.condition].cls}`}
                      >
                        {CONDITION_MAP[asset.condition].label}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[13px] font-medium ${STATUS_MAP[asset.status].cls}`}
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
            <table className="w-full text-left text-[13px] whitespace-nowrap">
              <thead className="sticky top-0 bg-surface-muted backdrop-blur z-10 border-b border-app-border">
                <tr>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Mã giường
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Vị trí phòng
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Loại giường
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Sinh viên đang dùng
                  </th>
                  <th className="px-5 py-3 font-semibold text-app-muted text-[13px] tracking-wide uppercase">
                    Trạng thái
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border">
                {paginatedBeds.map((bed) => (
                  <tr
                    key={bed.id}
                    className="hover:bg-surface-muted cursor-pointer transition"
                    onClick={() => setSelectedBed(bed)}
                  >
                    <td className="px-5 py-3 font-bold text-app">{bed.bedCode}</td>
                    <td className="px-5 py-3 text-app">
                      {bed.buildingName} - {bed.roomCode}
                    </td>
                    <td className="px-5 py-3 text-app-muted">
                      {bed.bedType === 'bunk'
                        ? `Tầng ${bed.bedLevel === 'top' ? 'trên' : 'dưới'}`
                        : 'Giường đơn'}
                    </td>
                    <td className="px-5 py-3">
                      {bed.currentStudentName ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary text-[13px]">
                            {bed.currentStudentName.charAt(0)}
                          </div>
                          <span className="font-medium text-app">{bed.currentStudentName}</span>
                        </div>
                      ) : (
                        <span className="text-app-muted italic">Trống</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[13px] font-medium ${BED_STATUS_MAP[bed.bedStatus].cls}`}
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
        <div className="border-app-border shrink-0 border-t px-5 py-3">
          <Pagination
            currentPage={safePage}
            totalItems={activeItems.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      {isAddModalOpen && <AddAssetModal onClose={() => setIsAddModalOpen(false)} />}
      {selectedAsset && <AssetModal asset={selectedAsset} onClose={() => setSelectedAsset(null)} />}
      {selectedBed && <BedModal bed={selectedBed} onClose={() => setSelectedBed(null)} />}
    </div>
  )
}
