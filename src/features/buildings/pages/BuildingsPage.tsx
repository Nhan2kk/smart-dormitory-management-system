import { Download, Plus, Search, X, Pencil } from 'lucide-react'
import { useState } from 'react'
import { MOCK_BUILDINGS } from '../../../mocks/buildings.mock'
import type { BuildingRecord } from '../../../common/types'
import { Dropdown, Pagination } from '../../../common/components'

// ─── Helpers ───────────────────────────────────────────────────────────────
function computeStats(buildings: BuildingRecord[]) {
  const totalBuildings = buildings.length
  const totalFloors = buildings.reduce((s, b) => s + b.floors, 0)
  const totalRooms = buildings.reduce((s, b) => s + b.rooms, 0)
  const occupiedRooms = buildings.reduce((s, b) => s + b.occupiedRooms, 0)
  const emptyRooms = totalRooms - occupiedRooms
  const occupancyRate = totalRooms > 0 ? ((occupiedRooms / totalRooms) * 100).toFixed(1) : '0.0'
  return { totalBuildings, totalFloors, totalRooms, occupiedRooms, emptyRooms, occupancyRate }
}

function BuildingDetailPanel({
  building,
  onClose,
}: {
  building: BuildingRecord
  onClose: () => void
}) {
  const [copyFrom, setCopyFrom] = useState('')
  const [includeBeds, setIncludeBeds] = useState(true)
  const [currentStatus, setCurrentStatus] = useState(building.status)

  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<BuildingRecord>(building)

  const totalBeds = editData.rooms * 4

  return (
    <div className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-app">Chi tiết tòa nhà</p>
          <p className="mt-0.5 text-[13px] text-app-muted">{editData.name}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted hover:text-app-muted"
        >
          <X size={15} />
        </button>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        {/* Status row */}
        <div className="flex items-center justify-between">
          <span className="text-[13px] text-app-muted">Trạng thái</span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${
              currentStatus === 'active'
                ? 'bg-success/10 text-success ring-1 ring-success/30'
                : 'bg-surface-muted text-app-muted ring-1 ring-app-border'
            }`}
          >
            {currentStatus === 'active' ? 'Đang hoạt động' : 'Tạm ngừng'}
          </span>
        </div>

        {/* Stat chips */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { value: editData.floors, label: 'Tầng' },
            { value: editData.rooms, label: 'Phòng' },
            { value: totalBeds, label: 'Giường' },
          ].map((c) => (
            <div
              key={c.label}
              className="flex flex-col items-center gap-0.5 rounded-xl bg-surface-muted py-3"
            >
              <span className="text-[22px] font-semibold text-app">{c.value}</span>
              <span className="text-[13px] font-semibold uppercase tracking-widest text-app-muted">
                {c.label}
              </span>
            </div>
          ))}
        </div>

        {/* Occupancy bar */}
        <div className="rounded-xl border border-app-border bg-surface-muted p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium text-app-muted">Tỷ lệ lấp đầy</span>
            <span className="text-[13px] font-bold text-app">{editData.occupancyRate}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-2 rounded-full bg-primary transition-all duration-500"
              style={{ width: `${editData.occupancyRate}%` }}
            />
          </div>
          <p className="mt-1.5 text-[13px] text-app-muted">
            {editData.occupiedRooms} / {editData.rooms} phòng đã có sinh viên
          </p>
        </div>

        {/* Info list */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-semibold text-app">Thông tin cơ bản</h3>
            <button
              type="button"
              onClick={() => setIsEditing(!isEditing)}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition ${isEditing ? 'bg-primary/10 text-primary' : 'text-app-muted hover:bg-surface-muted hover:text-app-muted'}`}
              title="Chỉnh sửa thông tin"
            >
              <Pencil size={13} />
            </button>
          </div>
          <div className="flex flex-col divide-y divide-app-border rounded-xl border border-app-border">
            {[
              {
                label: 'Tên tòa nhà',
                value: editData.name,
                editable: true,
                renderEdit: () => (
                  <input
                    type="text"
                    value={editData.name}
                    onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                    className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                  />
                ),
              },
              {
                label: 'Số tầng',
                value: `${editData.floors} tầng`,
                editable: true,
                renderEdit: () => (
                  <input
                    type="number"
                    value={editData.floors}
                    onChange={(e) =>
                      setEditData({ ...editData, floors: parseInt(e.target.value) || 0 })
                    }
                    className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                  />
                ),
              },
              {
                label: 'Số phòng',
                value: `${editData.rooms} phòng`,
                editable: true,
                renderEdit: () => (
                  <input
                    type="number"
                    value={editData.rooms}
                    onChange={(e) =>
                      setEditData({ ...editData, rooms: parseInt(e.target.value) || 0 })
                    }
                    className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                  />
                ),
              },
              { label: 'Số giường', value: `${totalBeds} giường` },
              {
                label: 'Giá cơ bản',
                value: new Intl.NumberFormat('vi-VN', {
                  style: 'currency',
                  currency: 'VND',
                }).format(editData.baseRoomPrice),
                editable: true,
                renderEdit: () => (
                  <input
                    type="number"
                    value={editData.baseRoomPrice}
                    onChange={(e) =>
                      setEditData({ ...editData, baseRoomPrice: parseInt(e.target.value) || 0 })
                    }
                    className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                  />
                ),
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between px-4 py-2.5 min-h-[44px]"
              >
                <span className="text-[13px] text-app-muted w-24 shrink-0">{row.label}</span>
                <div className="text-[13px] font-semibold text-app text-right flex-1 flex justify-end">
                  {isEditing && row.editable ? row.renderEdit!() : row.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Copy structure section */}
        <div className="flex flex-col gap-3 rounded-xl border border-app-border bg-surface-muted p-4">
          <p className="text-sm font-semibold text-app">Sao chép cấu trúc từ tòa khác</p>

          <div className="rounded-lg border border-primary bg-primary/10 px-3 py-2.5">
            <p className="text-[13px] leading-relaxed text-primary">
              Chọn tòa mẫu để sao chép cấu trúc tầng và phòng — tiết kiệm thời gian thiết lập.
            </p>
          </div>

          <Dropdown
            value={copyFrom}
            onChange={setCopyFrom}
            options={[
              { value: '', label: '— Không sao chép —' },
              ...MOCK_BUILDINGS.filter((b) => b.id !== building.id).map((b) => ({
                value: b.id,
                label: b.name,
              })),
            ]}
          />

          <button
            type="button"
            onClick={() => setIncludeBeds((v) => !v)}
            className="flex items-center justify-between rounded-xl border border-app-border bg-surface px-3 py-2.5 transition hover:bg-surface-muted"
          >
            <div className="text-left">
              <p className="text-[13px] font-semibold text-app">Bao gồm phòng &amp; giường</p>
              <p className="text-[13px] text-app-muted">Sao chép cả phòng và giường từ tòa mẫu</p>
            </div>
            <div
              className={`relative h-5 w-9 rounded-full transition-colors ${includeBeds ? 'bg-primary' : 'bg-surface-muted'}`}
            >
              <div
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface shadow transition-all ${includeBeds ? 'left-4' : 'left-0.5'}`}
              />
            </div>
          </button>
        </div>

        {/* Status toggle */}
        <div
          onClick={() => setCurrentStatus((s) => (s === 'active' ? 'inactive' : 'active'))}
          className="flex cursor-pointer items-center justify-between rounded-xl border border-app-border bg-surface-muted px-4 py-3 transition hover:bg-surface-muted"
        >
          <div>
            <p className="text-[13px] font-semibold text-app">Trạng thái hoạt động</p>
            <p className="text-[13px] text-app-muted">Bật để tòa nhận sinh viên</p>
          </div>
          <div
            className={`relative h-5 w-9 rounded-full transition-colors ${currentStatus === 'active' ? 'bg-primary' : 'bg-surface-muted'}`}
          >
            <div
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface shadow transition-all ${currentStatus === 'active' ? 'left-4' : 'left-0.5'}`}
            />
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      {isEditing && (
        <div className="border-t border-app-border bg-surface p-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setEditData(building)
              setIsEditing(false)
            }}
            className="flex-1 rounded-lg border border-app-border py-2 text-[13px] font-semibold text-app transition hover:bg-surface-muted"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="flex-[1.5] rounded-lg bg-primary py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary"
          >
            Lưu thay đổi
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Add Building Modal ──────────────────────────────────────────────────────────
function AddBuildingModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-5">
          <p className="mt-0.5 text-sm font-semibold text-app">Thêm tòa mới</p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-6 flex flex-col gap-4 text-[13px] text-app-muted">
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">Tên tòa nhà</label>
            <input
              type="text"
              placeholder="VD: Tòa D..."
              className="w-full rounded-xl border border-app-border bg-surface-muted px-3 py-2 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">Số tầng dự kiến</label>
            <input
              type="number"
              placeholder="VD: 5"
              className="w-full rounded-xl border border-app-border bg-surface-muted px-3 py-2 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">Giá phòng cơ bản (VNĐ)</label>
            <input
              type="number"
              placeholder="VD: 1500000"
              className="w-full rounded-xl border border-app-border bg-surface-muted px-3 py-2 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">Trạng thái</label>
            <Dropdown
              value="active"
              onChange={() => {}}
              options={[
                { value: 'active', label: 'Đang hoạt động' },
                { value: 'inactive', label: 'Tạm ngừng' },
              ]}
            />
          </div>
        </div>
        <div className="border-t border-app-border bg-surface-muted p-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-app-border py-2 text-[13px] font-semibold text-app-muted transition hover:bg-surface-muted"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg bg-primary py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary"
            >
              Lưu tòa nhà
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ──────────────────────────────────────────────────────────────
export function BuildingsPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'inactive'>('all')
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingRecord | null>(MOCK_BUILDINGS[0])
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10

  const stats = computeStats(MOCK_BUILDINGS)

  const STAT_CARDS = [
    {
      value: stats.totalBuildings,
      label: 'Tổng tòa nhà',
      sub: 'Đang hoạt động',
      accent: 'text-app',
    },
    {
      value: stats.totalFloors,
      label: 'Tổng số tầng',
      sub: `Trong ${stats.totalBuildings} tòa`,
      accent: 'text-app',
    },
    {
      value: stats.totalRooms,
      label: 'Tổng số phòng',
      sub: `Đang dùng: ${stats.occupiedRooms}`,
      accent: 'text-app',
    },
    {
      value: stats.emptyRooms,
      label: 'Phòng trống',
      sub: 'Khả dụng hiện tại',
      accent: 'text-secondary',
    },
    {
      value: `${stats.occupancyRate}%`,
      label: 'Tỷ lệ lấp đầy',
      sub: 'Trung bình toàn khu',
      accent: stats.occupancyRate >= '75' ? 'text-success' : 'text-warning',
    },
  ]

  const filtered = MOCK_BUILDINGS.filter((b) => {
    const matchSearch = b.name.toLowerCase().includes(search.toLowerCase())
    const matchTab = activeTab === 'all' || b.status === activeTab
    return matchSearch && matchTab
  })

  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  return (
    <>
      {showAddModal && <AddBuildingModal onClose={() => setShowAddModal(false)} />}
      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Page header ── */}
        <div className="flex shrink-0 items-center justify-between">
          <div>
            <h1 className="mt-0.5 text-[22px] font-semibold text-app">Quản lý tòa</h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-on-primary shadow-sm transition hover:bg-primary"
            >
              <Plus size={14} />
              Thêm tòa
            </button>
            <button
              type="button"
              className="flex items-center gap-2 rounded-xl border border-app-border bg-surface px-4 py-2.5 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
            >
              <Download size={14} />
              Xuất dữ liệu
            </button>
          </div>
        </div>

        {/* ── Main content ── */}
        <div className="flex min-h-0 flex-1 gap-4 overflow-hidden pt-2">
          {/* Left column */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            {/* Stat cards — no icon */}
            <div className="grid grid-cols-5 gap-3">
              {STAT_CARDS.map((card, i) => (
                <div
                  key={i}
                  className="flex flex-col justify-between rounded-xl border border-app-border bg-surface p-4 shadow-sm"
                >
                  <p className="text-[13px] font-semibold text-app-muted">{card.label}</p>
                  <p className={`mt-1 text-[22px] font-semibold ${card.accent}`}>{card.value}</p>
                  <p className="mt-1.5 text-[13px] text-app-muted">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* Quick actions — pill buttons
          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-app-border bg-surface px-5 py-3.5 shadow-sm">
            <span className="shrink-0 text-sm font-semibold text-app">Thao tác nhanh</span>
            <div className="ml-2 h-4 w-px bg-surface-muted" />
            <div className="flex flex-wrap gap-2">
              {QUICK_ACTIONS.map((a, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={a.action}
                  title={a.desc}
                  className="rounded-full border border-app-border bg-surface-muted px-4 py-1.5 text-[13px] font-semibold text-app transition hover:border-app-border hover:bg-primary hover:text-on-primary"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div> */}

            {/* Table card */}
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-sm">
              {/* Toolbar */}
              <div className="flex shrink-0 items-center gap-3 border-b border-app-border px-4 py-3">
                <div className="relative max-w-xs flex-1">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted"
                  />
                  <input
                    type="text"
                    placeholder="Tìm kiếm tòa nhà..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      setCurrentPage(1)
                    }}
                    className="w-full rounded-xl border border-app-border bg-surface-muted py-2 pl-8 pr-3 text-[13px] text-app placeholder:text-app-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
                  />
                </div>
                <div className="w-44">
                  <Dropdown
                    value={statusFilter}
                    onChange={(value) => {
                      setStatusFilter(value)
                      setCurrentPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'Tất cả trạng thái' },
                      { value: 'active', label: 'Đang hoạt động' },
                      { value: 'inactive', label: 'Tạm ngừng' },
                    ]}
                  />
                </div>
              </div>

              {/* Tabs */}
              <div className="flex shrink-0 border-b border-app-border px-2">
                {(
                  [
                    { id: 'all', label: `Tất cả (${MOCK_BUILDINGS.length})` },
                    {
                      id: 'active',
                      label: `Đang hoạt động (${MOCK_BUILDINGS.filter((b) => b.status === 'active').length})`,
                    },
                    {
                      id: 'inactive',
                      label: `Tạm ngừng (${MOCK_BUILDINGS.filter((b) => b.status === 'inactive').length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id)
                      setCurrentPage(1)
                    }}
                    className={`px-4 py-3 text-[13px] font-semibold transition ${activeTab === tab.id ? 'border-b-2 border-app-border text-app' : 'text-app-muted hover:text-app-muted'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Table */}
              <div className="min-h-0 flex-1 overflow-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-app-border bg-surface-muted">
                      {[
                        'STT',
                        'Tòa nhà',
                        'Số tầng',
                        'Số phòng',
                        'Tỷ lệ lấp đầy',
                        'Giá cơ bản',
                        'Trạng thái',
                      ].map((col) => (
                        <th
                          key={col}
                          className="px-5 py-2.5 text-left text-[13px] font-bold uppercase tracking-wide text-app-muted"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map((building, idx) => (
                      <tr
                        key={building.id}
                        onClick={() => setSelectedBuilding(building)}
                        className={`cursor-pointer border-b border-app-border transition-colors last:border-0 hover:bg-surface-muted ${selectedBuilding?.id === building.id ? 'bg-surface-muted' : ''}`}
                      >
                        <td className="px-5 py-3.5 text-[13px] text-app-muted">
                          {(currentPage - 1) * PAGE_SIZE + idx + 1}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            {/* Building avatar */}
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[13px] font-bold text-on-primary">
                              {building.id}
                            </div>
                            <span className="font-semibold text-app">{building.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[13px] font-bold text-app-muted">
                            {building.floors}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-app-muted">{building.rooms}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-muted">
                              <div
                                className="h-1.5 rounded-full bg-primary"
                                style={{ width: `${building.occupancyRate}%` }}
                              />
                            </div>
                            <span className="min-w-[40px] text-right text-[13px] font-semibold text-app-muted">
                              {building.occupancyRate}%
                            </span>
                          </div>
                          <p className="mt-0.5 text-[13px] text-app-muted">
                            {building.occupiedRooms}/{building.rooms} phòng
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-app-muted font-medium">
                          {new Intl.NumberFormat('vi-VN').format(building.baseRoomPrice)} đ
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${
                              building.status === 'active'
                                ? 'bg-success/10 text-success ring-1 ring-success/30'
                                : 'bg-surface-muted text-app-muted ring-1 ring-app-border'
                            }`}
                          >
                            {building.status === 'active' ? 'Đang hoạt động' : 'Tạm ngừng'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {paginated.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-[13px] text-app-muted">
                          Không tìm thấy tòa nhà nào phù hợp.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="shrink-0 border-t border-app-border px-4 py-3">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filtered.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setCurrentPage}
                />
              </div>
            </div>
          </div>

          {/* Right: detail panel */}
          {selectedBuilding && (
            <BuildingDetailPanel
              key={selectedBuilding.id}
              building={selectedBuilding}
              onClose={() => setSelectedBuilding(null)}
            />
          )}
        </div>
      </div>
    </>
  )
}
