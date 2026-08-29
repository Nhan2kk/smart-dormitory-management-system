import { Briefcase, Download, Laptop, Pencil, Plus, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MOCK_ROOMS } from '../mocks/rooms.mock'
import type { RoomRecord } from '../types/room.type'

// ─── Helpers ───────────────────────────────────────────────────────────────
const STATUS_MAP: Record<RoomRecord['status'], { label: string; cls: string; dotCls: string }> = {
  active:      { label: 'Đang sử dụng', cls: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200', dotCls: 'bg-blue-500' },
  empty:       { label: 'Còn trống',         cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', dotCls: 'bg-emerald-500' },
  maintenance: { label: 'Đang sửa chữa',       cls: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200', dotCls: 'bg-slate-500' },
}

function StatusDropdown({
  status,
  onChange,
}: {
  status: RoomRecord['status']
  onChange: (s: RoomRecord['status']) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const current = STATUS_MAP[status]

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold transition hover:opacity-80 ${current.cls}`}
      >
        {current.label}
        <svg className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-1 w-36 overflow-hidden rounded-xl border border-slate-100 bg-white p-1 shadow-lg">
            {(Object.keys(STATUS_MAP) as Array<RoomRecord['status']>).map((key) => {
              const item = STATUS_MAP[key]
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onChange(key)
                    setIsOpen(false)
                  }}
                  className={`block w-full rounded-lg px-3 py-2 text-left text-xs transition hover:bg-slate-50 ${status === key ? 'bg-slate-100 font-bold text-slate-900' : 'font-medium text-slate-600'}`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

// ─── Detail panel ──────────────────────────────────────────────────────────
function RoomDetailPanel({ room, onClose }: { room: RoomRecord; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'info' | 'history'>('info')
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<RoomRecord>(room)

  useEffect(() => {
    setEditData(room)
    setIsEditing(false)
  }, [room])

  const occupancyPct = editData.status === 'maintenance' ? 0 : Math.round((editData.occupants / editData.capacity) * 100)

  const isBunk = editData.hasBunkBeds === true
  const bedChunks = isBunk
    ? editData.beds.reduce((result, item, index) => { 
        const chunkIndex = Math.floor(index / 2)
        if(!result[chunkIndex]) result[chunkIndex] = []
        result[chunkIndex].push(item)
        return result
      }, [] as typeof editData.beds[])
    : editData.beds.map(b => [b])

  return (
    <div className="flex w-[384px] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-lg font-bold text-slate-900">Thông tin - Phòng {room.code}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X size={15} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 px-2">
        <button
          type="button"
          onClick={() => setActiveTab('info')}
          className={`px-4 py-3 text-sm font-semibold transition ${activeTab === 'info' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Thông tin
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-4 py-3 text-sm font-medium transition ${activeTab === 'history' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Lịch sử thay đổi
        </button>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
        {activeTab === 'info' ? (
          <>
            {/* Basic Info */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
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
              <div className="flex flex-col gap-3">
                {[
                  { label: 'Tòa nhà', value: editData.buildingName },
                  { label: 'Tầng', value: editData.floorName },
                  { label: 'Loại phòng', value: editData.type },
                  { label: 'Diện tích', value: `${editData.area} m²` },
                  { 
                    label: 'Loại giường', 
                    value: editData.hasBunkBeds ? 'Giường tầng' : 'Giường đơn',
                    editable: true,
                    renderEdit: () => (
                      <select 
                        value={editData.hasBunkBeds ? 'bunk' : 'single'}
                        onChange={(e) => setEditData({...editData, hasBunkBeds: e.target.value === 'bunk'})}
                        className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                      >
                        <option value="single">Giường đơn</option>
                        <option value="bunk">Giường tầng</option>
                      </select>
                    )
                  },
                  { 
                    label: 'Số giường', 
                    value: `${editData.capacity} giường`,
                    editable: true,
                    renderEdit: () => (
                      <input 
                        type="number"
                        min={1}
                        value={editData.capacity}
                        onChange={(e) => {
                          const newCapacity = parseInt(e.target.value) || 1;
                          const newBeds = Array.from({ length: newCapacity }).map((_, i) => {
                            const existingBed = editData.beds[i];
                            if (existingBed) return existingBed;
                            return { id: `new-b-${Date.now()}-${i}`, code: String(i + 1).padStart(2, '0'), status: 'available' };
                          });
                          setEditData({
                            ...editData,
                            capacity: newCapacity,
                            type: `Phòng ${newCapacity} người`,
                            beds: newBeds as any
                          });
                        }}
                        className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                      />
                    )
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center">
                    <div className="w-8 text-slate-400">
                      <div className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                    </div>
                    <div className="w-28 text-sm text-slate-500">{row.label}</div>
                    <div className="flex-1 text-sm font-medium text-slate-800">
                      {isEditing && row.editable ? row.renderEdit!() : row.value}
                    </div>
                  </div>
                ))}
                <div className="flex items-center">
                  <div className="w-8 text-slate-400">
                    <div className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                  </div>
                  <div className="w-28 text-sm text-slate-500">Tình trạng</div>
                  <div className="flex-1">
                    {isEditing ? (
                      <select
                        value={editData.status}
                        onChange={(e) => setEditData({...editData, status: e.target.value as any})}
                        className="w-full rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
                      >
                        <option value="active">Đang sử dụng</option>
                        <option value="empty">Còn trống</option>
                        <option value="maintenance">Đang sửa chữa</option>
                      </select>
                    ) : (
                      <StatusDropdown status={editData.status} onChange={() => {}} />
                    )}
                  </div>
                </div>
                <div className="flex items-center">
                  <div className="w-8 text-slate-400">
                    <div className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                  </div>
                  <div className="w-28 text-sm text-slate-500">Tỷ lệ lấp đầy</div>
                  <div className="flex-1 text-sm font-medium text-slate-800">{occupancyPct}%</div>
                </div>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* Beds Layout */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">Bố trí giường</h3>
                <button type="button" className="rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100">
                  Chỉnh sửa bố trí
                </button>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col items-center">
                <div className="relative w-full border-2 border-slate-700 bg-white p-4 pb-12 shadow-inner">
                  {/* Door arc at bottom center */}
                  <div className="absolute bottom-0 left-1/2 -ml-8 h-12 w-12 rounded-tl-full border-l-2 border-t-2 border-slate-700 bg-slate-50/50" style={{ marginBottom: '-2px' }} />
                  
                  {/* Beds grid */}
                  <div className={`grid gap-4 justify-items-center ${isBunk ? 'grid-cols-2' : 'grid-cols-2'}`}>
                    {bedChunks.map((chunk, idx) => {
                      if (chunk.length === 1) {
                        const bed = chunk[0]
                        return (
                          <div key={bed.id} className="flex h-40 w-16 flex-col items-center justify-between overflow-hidden rounded-sm border border-blue-200 bg-blue-50/50 shadow-sm">
                            <div className="flex h-8 w-full items-center justify-center border-b border-blue-200 bg-blue-50">
                              <span className="text-xs">🛏️</span>
                            </div>
                            <div className="flex flex-1 items-center justify-center">
                              <span className="text-xl font-bold text-blue-700">{bed.code}</span>
                            </div>
                            <div className="flex h-8 w-full items-center justify-center gap-1.5 border-t border-blue-200 bg-blue-50 text-blue-400">
                              <Briefcase size={11} strokeWidth={2.5} />
                              <Laptop size={11} strokeWidth={2.5} />
                            </div>
                          </div>
                        )
                      }
                      
                      const [bed1, bed2] = chunk
                      return (
                        <div key={bed1.id} className="flex h-52 w-[72px] flex-col overflow-hidden rounded-md border-2 border-slate-300 bg-slate-50 shadow-sm">
                          {/* Top bed */}
                          <div className="flex flex-1 flex-col items-center justify-between border-b-2 border-slate-300 bg-sky-50 p-1.5">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-sky-500">Tầng 2</span>
                            <span className="text-xl font-black text-sky-700">{bed2.code}</span>
                            <span className="text-[10px]">🛏️</span>
                          </div>
                          {/* Bottom bed */}
                          <div className="flex flex-1 flex-col items-center justify-between bg-blue-50/80 p-1.5">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-blue-600">Tầng 1</span>
                            <span className="text-xl font-black text-blue-700">{bed1.code}</span>
                            <div className="flex gap-1 text-blue-400">
                              <Briefcase size={10} strokeWidth={2.5} />
                              <Laptop size={10} strokeWidth={2.5} />
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* Notes */}
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-slate-800">Ghi chú</h3>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
                {room.notes || 'Chưa có ghi chú'}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center text-sm text-slate-500 mt-4">Chưa có lịch sử thay đổi</div>
        )}
      </div>

      {/* ── Footer ── */}
      {isEditing ? (
        <div className="border-t border-slate-100 bg-white p-4 flex gap-2">
          <button
            type="button"
            onClick={() => { setEditData(room); setIsEditing(false) }}
            className="flex-1 rounded-lg border border-slate-300 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="flex-[1.5] rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Lưu thay đổi
          </button>
        </div>
      ) : (
        <div className="border-t border-slate-100 bg-white p-4 flex flex-col gap-3">
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Áp dụng dữ liệu cho tất cả phòng
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Add room modal ────────────────────────────────────────────────────────
function AddRoomModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <p className="mt-0.5 text-lg font-bold text-slate-900">Thêm phòng mới</p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-6 text-center text-sm text-slate-500">
          Chức năng đang được phát triển...
        </div>
      </div>
    </div>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────
export function RoomsPage() {
  const [search, setSearch]               = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [floorFilter, setFloorFilter]       = useState('all')
  const [activeTab, setActiveTab]         = useState<'all' | 'active' | 'empty' | 'maintenance'>('all')
  const [selectedRoom, setSelectedRoom]   = useState<RoomRecord | null>(MOCK_ROOMS[0])
  const [showAddModal, setShowAddModal]   = useState(false)
  const [currentPage, setCurrentPage]     = useState(1)
  const PAGE_SIZE = 10

  // ── Stats ──
  const total       = MOCK_ROOMS.length
  const active      = MOCK_ROOMS.filter((r) => r.status === 'active').length
  const empty       = MOCK_ROOMS.filter((r) => r.status === 'empty').length
  const maintenance = MOCK_ROOMS.filter((r) => r.status === 'maintenance').length
  const avgOcc      = total > 0
    ? (MOCK_ROOMS.reduce((s, r) => s + (r.occupants / r.capacity), 0) / total * 100).toFixed(1)
    : '0.0'

  // ── Filtering ──
  const buildings = Array.from(new Set(MOCK_ROOMS.map((r) => r.buildingId)))
  const floors = Array.from(new Set(MOCK_ROOMS.filter(r => buildingFilter === 'all' || r.buildingId === buildingFilter).map((r) => r.floorId)))

  const filtered = MOCK_ROOMS.filter((r) => {
    const q = search.toLowerCase()
    return (
      (r.code.toLowerCase().includes(q) || r.buildingName.toLowerCase().includes(q)) &&
      (buildingFilter === 'all' || r.buildingId === buildingFilter) &&
      (floorFilter === 'all' || r.floorId === floorFilter) &&
      (activeTab === 'all' || r.status === activeTab)
    )
  })
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const STAT_CARDS = [
    { value: 180,       label: 'Tổng số phòng',      sub: 'Trong 5 tòa',                               accent: 'text-slate-800',   bar: null },
    { value: 172,      label: 'Đang sử dụng',       sub: 'Chiếm: 95,6%',   accent: 'text-blue-600', bar: 95.6 },
    { value: 7,       label: 'Phòng trống',          sub: 'Chiếm: 4,4%',    accent: 'text-emerald-600',     bar: 4.4 },
    { value: `86,1%`, label: 'Tỷ lệ lấp đầy',       sub: '',                              accent: 'text-slate-800',   bar: 86.1 },
  ]

  const QUICK_ACTIONS = [
    { label: 'Quản lý tòa',  desc: 'Xem và quản lý tất cả tầng',      action: () => {} },
    { label: 'Quản lý tầng',  desc: 'Xem và quản lý tất cả phòng',       action: () => {} },
    { label: 'Quản lý giường', desc: 'Xem và quản lý tất cả giường',      action: () => {} },
    { label: 'Sơ đồ tổng thể', desc: 'Xem sơ đồ bố trí ký túc xá',     action: () => {} },
  ]

  return (
    <>
      {showAddModal && <AddRoomModal onClose={() => setShowAddModal(false)} />}

      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Page header ── */}
        <div className="flex shrink-0 items-center justify-between">
          <div>
            <h1 className="mt-0.5 text-[22px] font-extrabold text-slate-900">Quản lý phòng</h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
            >
              <Plus size={14} />
              Thêm phòng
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

            {/* Stat cards — no icon, clean number focus */}
            <div className="grid grid-cols-4 gap-3">
              {STAT_CARDS.map((card, i) => (
                <div key={i} className="flex flex-col justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                  <p className="text-[11px] font-semibold text-slate-400">{card.label}</p>
                  <p className={`mt-1 text-3xl font-extrabold ${card.accent}`}>{card.value}</p>
                  {card.bar !== null && (
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-1 rounded-full bg-current opacity-40 transition-all"
                        style={{ width: `${card.bar}%`, color: 'inherit' }}
                      />
                    </div>
                  )}
                  <p className="mt-1.5 text-[11px] text-slate-400">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* Quick actions — pill buttons, no icon box */}
            {/* <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-slate-100 bg-white px-5 py-3.5 shadow-sm">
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
                <div className="relative flex-1 max-w-xs">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Tìm kiếm phòng..."
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-sm text-slate-700 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                  />
                </div>
                <select
                  value={buildingFilter}
                  onChange={(e) => { setBuildingFilter(e.target.value); setCurrentPage(1) }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                >
                  <option value="all">Tất cả tòa</option>
                  {buildings.map((b) => (
                    <option key={b} value={b}>Tòa {b}</option>
                  ))}
                </select>
                <select
                  value={floorFilter}
                  onChange={(e) => { setFloorFilter(e.target.value); setCurrentPage(1) }}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                >
                  <option value="all">Tất cả tầng</option>
                  {floors.map((f) => (
                    <option key={f} value={f}>Tầng {f}</option>
                  ))}
                </select>
              </div>

              {/* Tabs */}
              <div className="flex shrink-0 border-b border-slate-100 px-2">
                {([
                  { id: 'all',    label: `Tất cả phòng (${total})` },
                  { id: 'active', label: `Đang sử dụng (${active})` },
                  { id: 'empty',  label: `Còn trống (${empty})` },
                  { id: 'maintenance', label: `Đang sửa chữa (${maintenance})` },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => { setActiveTab(tab.id); setCurrentPage(1) }}
                    className={`px-4 py-3 text-[13px] font-semibold transition ${activeTab === tab.id ? 'border-b-2 border-blue-600 text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Table */}
              <div className="flex-1 overflow-x-auto overflow-y-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-slate-50 shadow-sm">
                    <tr>
                      <th className="px-5 py-3 font-semibold text-slate-500">STT</th>
                      <th className="px-5 py-3 font-semibold text-slate-500">Mã phòng</th>
                      <th className="px-5 py-3 font-semibold text-slate-500">Loại phòng</th>
                      <th className="px-5 py-3 text-center font-semibold text-slate-500">Số giường</th>
                      <th className="px-5 py-3 text-center font-semibold text-slate-500">Tình trạng</th>
                      <th className="px-5 py-3 font-semibold text-slate-500">Tỷ lệ lấp đầy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginated.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          Không tìm thấy phòng nào.
                        </td>
                      </tr>
                    ) : (
                      paginated.map((room, idx) => {
                        const { label, cls } = STATUS_MAP[room.status]
                        const isSelected = selectedRoom?.id === room.id
                        const occupancy = room.status === 'maintenance' ? 0 : Math.round((room.occupants / room.capacity) * 100)

                        return (
                          <tr
                            key={room.id}
                            onClick={() => setSelectedRoom(room)}
                            className={`cursor-pointer transition hover:bg-slate-50 ${isSelected ? 'bg-blue-50/30' : ''}`}
                          >
                            <td className="px-5 py-4 text-slate-500">{(currentPage - 1) * PAGE_SIZE + idx + 1}</td>
                            <td className="px-5 py-4 font-semibold text-blue-600">{room.code}</td>
                            <td className="px-5 py-4 text-slate-600">{room.type}</td>
                            <td className="px-5 py-4 text-center font-medium text-slate-600">{room.capacity}</td>
                            <td className="px-5 py-4 text-center">
                              <span className={`inline-flex rounded-sm px-2 py-1 text-xs font-medium ${cls.replace('ring-1', '')}`}>{label}</span>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                                  <div className="h-full bg-slate-900 transition-all" style={{ width: `${occupancy}%` }} />
                                </div>
                                <span className="text-xs font-medium text-slate-600">{occupancy}%</span>
                              </div>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 bg-white px-5 py-3">
                  <span className="text-xs text-slate-500">
                    Đang hiển thị {(currentPage - 1) * PAGE_SIZE + 1} - {Math.min(currentPage * PAGE_SIZE, filtered.length)} / {filtered.length}
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCurrentPage(i + 1)}
                        className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold transition ${
                          currentPage === i + 1 ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right sidebar */}
          {selectedRoom ? (
            <RoomDetailPanel room={selectedRoom} onClose={() => setSelectedRoom(null)} />
          ) : (
            <div className="flex w-[384px] shrink-0 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-slate-400">
              <span className="mb-2 text-2xl">🏢</span>
              <p className="text-sm">Chọn một phòng để xem chi tiết</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
