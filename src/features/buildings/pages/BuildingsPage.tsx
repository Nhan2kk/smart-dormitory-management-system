import { ChevronLeft, ChevronRight, Download, Plus, Search, X, Pencil } from 'lucide-react'
import { useState, useEffect } from 'react'
import { MOCK_BUILDINGS } from '../mocks/buildings.mock'
import type { BuildingRecord } from '../types/building.type'
import { Dropdown } from '../../../common/components'

// ─── Helpers ───────────────────────────────────────────────────────────────
function computeStats(buildings: BuildingRecord[]) {
  const totalBuildings = buildings.length
  const totalFloors    = buildings.reduce((s, b) => s + b.floors, 0)
  const totalRooms     = buildings.reduce((s, b) => s + b.rooms, 0)
  const occupiedRooms  = buildings.reduce((s, b) => s + b.occupiedRooms, 0)
  const emptyRooms     = totalRooms - occupiedRooms
  const occupancyRate  = totalRooms > 0 ? ((occupiedRooms / totalRooms) * 100).toFixed(1) : '0.0'
  return { totalBuildings, totalFloors, totalRooms, occupiedRooms, emptyRooms, occupancyRate }
}

function BuildingDetailPanel({ building, onClose }: { building: BuildingRecord; onClose: () => void }) {
  const [copyFrom, setCopyFrom] = useState('')
  const [includeBeds, setIncludeBeds] = useState(true)
  const [currentStatus, setCurrentStatus] = useState(building.status)
  
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<BuildingRecord>(building)

  useEffect(() => {
    setEditData(building)
    setIsEditing(false)
  }, [building])

  const totalBeds = editData.rooms * 4

  return (
    <div className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Chi tiết tòa nhà</p>
          <p className="mt-0.5 text-base font-bold text-slate-900">{editData.name}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X size={15} />
        </button>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        {/* Status row */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-500">Trạng thái</span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              currentStatus === 'active'
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
            }`}
          >
            {currentStatus === 'active' ? 'Đang hoạt động' : 'Tạm ngừng'}
          </span>
        </div>

        {/* Stat chips */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { value: editData.floors,       label: 'Tầng' },
            { value: editData.rooms,        label: 'Phòng' },
            { value: totalBeds,             label: 'Giường' },
          ].map((c) => (
            <div key={c.label} className="flex flex-col items-center gap-0.5 rounded-xl bg-slate-50 py-3">
              <span className="text-2xl font-extrabold text-slate-800">{c.value}</span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">{c.label}</span>
            </div>
          ))}
        </div>

        {/* Occupancy bar */}
        <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Tỷ lệ lấp đầy</span>
            <span className="text-sm font-bold text-slate-800">{editData.occupancyRate}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-2 rounded-full bg-slate-800 transition-all duration-500"
              style={{ width: `${editData.occupancyRate}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            {editData.occupiedRooms} / {editData.rooms} phòng đã có sinh viên
          </p>
        </div>

        {/* Info list */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-slate-800">Thông tin cơ bản</h3>
            <button 
              type="button" 
              onClick={() => setIsEditing(!isEditing)}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition ${isEditing ? 'bg-blue-100 text-blue-600' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'}`}
              title="Chỉnh sửa thông tin"
            >
              <Pencil size={13} />
            </button>
          </div>
          <div className="flex flex-col divide-y divide-slate-100 rounded-xl border border-slate-100">
            {[
              { 
                label: 'Tên tòa nhà',  
                value: editData.name,
                editable: true,
                renderEdit: () => (
                  <input 
                    type="text"
                    value={editData.name}
                    onChange={(e) => setEditData({...editData, name: e.target.value})}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                  />
                )
              },
              { 
                label: 'Số tầng',      
                value: `${editData.floors} tầng`,
                editable: true,
                renderEdit: () => (
                  <input 
                    type="number"
                    value={editData.floors}
                    onChange={(e) => setEditData({...editData, floors: parseInt(e.target.value) || 0})}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                  />
                )
              },
              { 
                label: 'Số phòng',     
                value: `${editData.rooms} phòng`,
                editable: true,
                renderEdit: () => (
                  <input 
                    type="number"
                    value={editData.rooms}
                    onChange={(e) => setEditData({...editData, rooms: parseInt(e.target.value) || 0})}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                  />
                )
              },
              { label: 'Số giường',    value: `${totalBeds} giường` },
              { 
                label: 'Giá cơ bản',   
                value: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(editData.baseRoomPrice),
                editable: true,
                renderEdit: () => (
                  <input 
                    type="number"
                    value={editData.baseRoomPrice}
                    onChange={(e) => setEditData({...editData, baseRoomPrice: parseInt(e.target.value) || 0})}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                  />
                )
              },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between px-4 py-2.5 min-h-[44px]">
                <span className="text-xs text-slate-500 w-24 shrink-0">{row.label}</span>
                <div className="text-xs font-semibold text-slate-700 text-right flex-1 flex justify-end">
                  {isEditing && row.editable ? row.renderEdit!() : row.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Copy structure section */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
          <p className="text-xs font-bold text-slate-700">Sao chép cấu trúc từ tòa khác</p>

          <div className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2.5">
            <p className="text-[11px] leading-relaxed text-blue-700">
              Chọn tòa mẫu để sao chép cấu trúc tầng và phòng — tiết kiệm thời gian thiết lập.
            </p>
          </div>

          <Dropdown
            value={copyFrom}
            onChange={setCopyFrom}
            options={[
              { value: '', label: '— Không sao chép —' },
              ...MOCK_BUILDINGS.filter((b) => b.id !== building.id).map((b) => ({ value: b.id, label: b.name }))
            ]}
          />

          <button
            type="button"
            onClick={() => setIncludeBeds((v) => !v)}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition hover:bg-slate-50"
          >
            <div className="text-left">
              <p className="text-xs font-semibold text-slate-700">Bao gồm phòng &amp; giường</p>
              <p className="text-[11px] text-slate-400">Sao chép cả phòng và giường từ tòa mẫu</p>
            </div>
            <div
              className={`relative h-5 w-9 rounded-full transition-colors ${includeBeds ? 'bg-slate-900' : 'bg-slate-200'}`}
            >
              <div
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${includeBeds ? 'left-4' : 'left-0.5'}`}
              />
            </div>
          </button>
        </div>

        {/* Status toggle */}
        <div
          onClick={() => setCurrentStatus((s) => (s === 'active' ? 'inactive' : 'active'))}
          className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3 transition hover:bg-slate-100"
        >
          <div>
            <p className="text-xs font-semibold text-slate-700">Trạng thái hoạt động</p>
            <p className="text-[11px] text-slate-400">Bật để tòa nhận sinh viên</p>
          </div>
          <div
            className={`relative h-5 w-9 rounded-full transition-colors ${currentStatus === 'active' ? 'bg-slate-900' : 'bg-slate-200'}`}
          >
            <div
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${currentStatus === 'active' ? 'left-4' : 'left-0.5'}`}
            />
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      {isEditing && (
        <div className="border-t border-slate-100 bg-white p-4 flex gap-2">
          <button
            type="button"
            onClick={() => { setEditData(building); setIsEditing(false) }}
            className="flex-1 rounded-lg border border-slate-300 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="flex-[1.5] rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <p className="mt-0.5 text-lg font-bold text-slate-900">Thêm tòa mới</p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-6 flex flex-col gap-4 text-sm text-slate-600">
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-slate-900">Tên tòa nhà</label>
            <input type="text" placeholder="VD: Tòa D..." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-slate-900">Số tầng dự kiến</label>
            <input type="number" placeholder="VD: 5" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-slate-900">Giá phòng cơ bản (VNĐ)</label>
            <input type="number" placeholder="VD: 1500000" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-slate-900">Trạng thái</label>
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
        <div className="border-t border-slate-100 bg-slate-50/50 p-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Hủy bỏ
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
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
  const [search, setSearch]               = useState('')
  const [statusFilter, setStatusFilter]   = useState('all')
  const [activeTab, setActiveTab]         = useState<'all' | 'active' | 'inactive'>('all')
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingRecord | null>(MOCK_BUILDINGS[0])
  const [showAddModal, setShowAddModal]   = useState(false)
  const [currentPage, setCurrentPage]     = useState(1)
  const PAGE_SIZE = 10

  const stats = computeStats(MOCK_BUILDINGS)

  const STAT_CARDS = [
    { value: stats.totalBuildings,   label: 'Tổng tòa nhà',     sub: 'Đang hoạt động',                       accent: 'text-slate-800' },
    { value: stats.totalFloors,      label: 'Tổng số tầng',      sub: `Trong ${stats.totalBuildings} tòa`,    accent: 'text-slate-800' },
    { value: stats.totalRooms,       label: 'Tổng số phòng',     sub: `Đang dùng: ${stats.occupiedRooms}`,   accent: 'text-slate-800' },
    { value: stats.emptyRooms,       label: 'Phòng trống',        sub: 'Khả dụng hiện tại',                   accent: 'text-sky-600'   },
    { value: `${stats.occupancyRate}%`, label: 'Tỷ lệ lấp đầy',  sub: 'Trung bình toàn khu',                 accent: stats.occupancyRate >= '75' ? 'text-emerald-600' : 'text-amber-600' },
  ]

  const filtered = MOCK_BUILDINGS.filter((b) => {
    const matchSearch = b.name.toLowerCase().includes(search.toLowerCase())
    const matchTab    = activeTab === 'all' || b.status === activeTab
    return matchSearch && matchTab
  })

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  return (
    <>
    {showAddModal && <AddBuildingModal onClose={() => setShowAddModal(false)} />}
    <div className="flex h-full flex-col overflow-hidden">
      {/* ── Page header ── */}
      <div className="flex shrink-0 items-center justify-between">
        <div>
          <h1 className="mt-0.5 text-[22px] font-extrabold text-slate-900">Quản lý tòa</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
          >
            <Plus size={14} />
            Thêm tòa
          </button>
          <button
            type="button"
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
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
              <div key={i} className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-semibold text-slate-400">{card.label}</p>
                <p className={`mt-1 text-3xl font-extrabold ${card.accent}`}>{card.value}</p>
                <p className="mt-1.5 text-[11px] text-slate-400">{card.sub}</p>
              </div>
            ))}
          </div>

          {/* Quick actions — pill buttons
          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-slate-100 bg-white px-5 py-3.5 shadow-sm">
            <span className="shrink-0 text-xs font-bold uppercase tracking-widest text-slate-400">Thao tác nhanh</span>
            <div className="ml-2 h-4 w-px bg-slate-200" />
            <div className="flex flex-wrap gap-2">
              {QUICK_ACTIONS.map((a, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={a.action}
                  title={a.desc}
                  className="rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 hover:bg-slate-900 hover:text-white"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div> */}

          {/* Table card */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            {/* Toolbar */}
            <div className="flex shrink-0 items-center gap-3 border-b border-slate-100 px-4 py-3">
              <div className="relative max-w-xs flex-1">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm tòa nhà..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-sm text-slate-700 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
              </div>
              <div className="w-44">
                <Dropdown
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { value: 'all', label: 'Tất cả trạng thái' },
                    { value: 'active', label: 'Đang hoạt động' },
                    { value: 'inactive', label: 'Tạm ngừng' },
                  ]}
                />
              </div>
            </div>

            {/* Tabs */}
            <div className="flex shrink-0 border-b border-slate-100 px-2">
              {([
                { id: 'all',      label: `Tất cả (${MOCK_BUILDINGS.length})` },
                { id: 'active',   label: `Đang hoạt động (${MOCK_BUILDINGS.filter((b) => b.status === 'active').length})` },
                { id: 'inactive', label: `Tạm ngừng (${MOCK_BUILDINGS.filter((b) => b.status === 'inactive').length})` },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => { setActiveTab(tab.id); setCurrentPage(1) }}
                  className={`px-4 py-3 text-[13px] font-semibold transition ${activeTab === tab.id ? 'border-b-2 border-slate-900 text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Table */}
            <div className="min-h-0 flex-1 overflow-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    {['STT', 'Tòa nhà', 'Số tầng', 'Số phòng', 'Tỷ lệ lấp đầy', 'Giá cơ bản', 'Trạng thái'].map((col) => (
                      <th key={col} className="px-5 py-2.5 text-left text-[11px] font-bold uppercase tracking-wide text-slate-400">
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
                      className={`cursor-pointer border-b border-slate-50 transition-colors last:border-0 hover:bg-slate-50 ${selectedBuilding?.id === building.id ? 'bg-slate-50' : ''}`}
                    >
                      <td className="px-5 py-3.5 text-xs text-slate-400">
                        {(currentPage - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          {/* Building avatar */}
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                            {building.id}
                          </div>
                          <span className="font-semibold text-slate-900">{building.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                          {building.floors}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{building.rooms}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-1.5 rounded-full bg-slate-800"
                              style={{ width: `${building.occupancyRate}%` }}
                            />
                          </div>
                          <span className="min-w-[40px] text-right text-xs font-semibold text-slate-600">
                            {building.occupancyRate}%
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {building.occupiedRooms}/{building.rooms} phòng
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 font-medium">
                        {new Intl.NumberFormat('vi-VN').format(building.baseRoomPrice)} đ
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            building.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                          }`}
                        >
                          {building.status === 'active' ? 'Đang hoạt động' : 'Tạm ngừng'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {paginated.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-sm text-slate-400">
                        Không tìm thấy tòa nhà nào phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex shrink-0 items-center justify-between border-t border-slate-100 px-4 py-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:bg-slate-50 disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setCurrentPage(p)}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition ${currentPage === p ? 'bg-slate-900 text-white' : 'border border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                  >
                    {p}
                  </button>
                ))}
                {totalPages > 5 && <span className="px-1 text-slate-400">...</span>}
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:bg-slate-50 disabled:opacity-30"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
              <p className="text-xs text-slate-400">
                {Math.min((currentPage - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} / {filtered.length} tòa nhà
              </p>
            </div>
          </div>
        </div>

        {/* Right: detail panel */}
        {selectedBuilding && (
          <BuildingDetailPanel
            building={selectedBuilding}
            onClose={() => setSelectedBuilding(null)}
          />
        )}
      </div>
      </div>
    </>
  )
}
