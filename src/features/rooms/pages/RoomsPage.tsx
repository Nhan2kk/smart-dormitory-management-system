import { Briefcase, Download, Laptop, Pencil, Search, X } from 'lucide-react'
import { useState } from 'react'
import { MOCK_ROOMS } from '../../../mocks/rooms.mock'
import type { BedRecord, RoomRecord, RoomStatus } from '../../../common/types/room.type'
import { Dropdown, Pagination } from '../../../common/components'

const STATUS_MAP: Record<RoomRecord['status'], { label: string; cls: string; dotCls: string }> = {
  active: {
    label: 'Đang sử dụng',
    cls: 'bg-primary/10 text-primary ring-1 ring-primary/30',
    dotCls: 'bg-primary/100',
  },
  empty: {
    label: 'Còn trống',
    cls: 'bg-success/10 text-success ring-1 ring-success/30',
    dotCls: 'bg-success/100',
  },
  maintenance: {
    label: 'Đang sửa chữa',
    cls: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
    dotCls: 'bg-surface-muted0',
  },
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
        className={`flex items-center gap-2 rounded-full px-3 py-1 text-[13px] font-semibold transition hover:opacity-80 ${current.cls}`}
      >
        {current.label}
        <svg
          className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-full z-20 mt-1 w-36 overflow-hidden rounded-xl border border-app-border bg-surface p-1 shadow-lg">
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
                  className={`block w-full rounded-lg px-3 py-2 text-left text-[13px] transition hover:bg-surface-muted ${status === key ? 'bg-surface-muted font-bold text-app' : 'font-medium text-app-muted'}`}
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

function RoomDetailPanel({ room, onClose }: { room: RoomRecord; onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'info' | 'history'>('info')
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<RoomRecord>(room)

  const occupancyPct =
    editData.status === 'maintenance'
      ? 0
      : Math.round((editData.occupants / editData.capacity) * 100)

  const isBunk = editData.hasBunkBeds === true
  const bedChunks = isBunk
    ? editData.beds.reduce(
        (result, item, index) => {
          const chunkIndex = Math.floor(index / 2)
          if (!result[chunkIndex]) result[chunkIndex] = []
          result[chunkIndex].push(item)
          return result
        },
        [] as (typeof editData.beds)[],
      )
    : editData.beds.map((b) => [b])

  return (
    <div className="flex w-[384px] shrink-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-app">Thông tin - Phòng {room.code}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted hover:text-app-muted"
        >
          <X size={15} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-app-border px-2">
        <button
          type="button"
          onClick={() => setActiveTab('info')}
          className={`px-4 py-3 text-[13px] font-semibold transition ${activeTab === 'info' ? 'border-b-2 border-primary text-primary' : 'text-app-muted hover:text-app'}`}
        >
          Thông tin
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-4 py-3 text-[13px] font-medium transition ${activeTab === 'history' ? 'border-b-2 border-primary text-primary' : 'text-app-muted hover:text-app'}`}
        >
          Lịch sử thay đổi
        </button>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        {activeTab === 'info' ? (
          <>
            {/* Basic Info */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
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
              <div className="flex flex-col gap-3">
                {[
                  { label: 'Tòa nhà', value: editData.buildingName },
                  { label: 'Tầng', value: editData.floorName },
                  { label: 'Loại phòng', value: editData.type },
                  { label: 'Diện tích', value: `${editData.area} m²` },
                  {
                    label: 'Giá phòng',
                    value: new Intl.NumberFormat('vi-VN', {
                      style: 'currency',
                      currency: 'VND',
                    }).format(editData.price),
                    editable: true,
                    renderEdit: () => (
                      <input
                        type="number"
                        value={editData.price}
                        onChange={(e) =>
                          setEditData({ ...editData, price: parseInt(e.target.value) || 0 })
                        }
                        className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                      />
                    ),
                  },
                  {
                    label: 'Loại giường',
                    value: editData.hasBunkBeds ? 'Giường tầng' : 'Giường đơn',
                    editable: true,
                    renderEdit: () => (
                      <select
                        value={editData.hasBunkBeds ? 'bunk' : 'single'}
                        onChange={(e) =>
                          setEditData({ ...editData, hasBunkBeds: e.target.value === 'bunk' })
                        }
                        className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                      >
                        <option value="single">Giường đơn</option>
                        <option value="bunk">Giường tầng</option>
                      </select>
                    ),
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
                          const newCapacity = parseInt(e.target.value) || 1
                          const newBeds: BedRecord[] = Array.from({ length: newCapacity }).map(
                            (_, i) => {
                              const existingBed = editData.beds[i]
                              if (existingBed) return existingBed
                              return {
                                id: `new-b-${Date.now()}-${i}`,
                                code: String(i + 1).padStart(2, '0'),
                                status: 'available',
                              }
                            },
                          )
                          setEditData({
                            ...editData,
                            capacity: newCapacity,
                            type: `Phòng ${newCapacity} người`,
                            beds: newBeds,
                          })
                        }}
                        className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                      />
                    ),
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center">
                    <div className="w-8 text-app-muted">
                      <div className="h-1.5 w-1.5 rounded-full bg-surface-muted" />
                    </div>
                    <div className="w-28 text-[13px] text-app-muted">{row.label}</div>
                    <div className="flex-1 text-[13px] font-medium text-app">
                      {isEditing && row.editable ? row.renderEdit!() : row.value}
                    </div>
                  </div>
                ))}
                <div className="flex items-center">
                  <div className="w-8 text-app-muted">
                    <div className="h-1.5 w-1.5 rounded-full bg-surface-muted" />
                  </div>
                  <div className="w-28 text-[13px] text-app-muted">Tình trạng</div>
                  <div className="flex-1">
                    {isEditing ? (
                      <select
                        value={editData.status}
                        onChange={(e) =>
                          setEditData({ ...editData, status: e.target.value as RoomStatus })
                        }
                        className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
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
                  <div className="w-8 text-app-muted">
                    <div className="h-1.5 w-1.5 rounded-full bg-surface-muted" />
                  </div>
                  <div className="w-28 text-[13px] text-app-muted">Tỷ lệ lấp đầy</div>
                  <div className="flex-1 text-[13px] font-medium text-app">{occupancyPct}%</div>
                </div>
              </div>
            </div>

            <hr className="border-app-border" />

            {/* Beds Layout */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-app">Bố trí giường</h3>
                <button
                  type="button"
                  className="rounded-md bg-primary/10 px-2 py-1 text-[13px] font-medium text-primary hover:bg-primary/10"
                >
                  Chỉnh sửa bố trí
                </button>
              </div>
              <div className="rounded-xl border border-app-border bg-surface-muted p-4 flex flex-col items-center">
                <div className="relative w-full border-2 border-app-border bg-surface p-4 pb-12 shadow-inner">
                  {/* Door arc at bottom center */}
                  <div
                    className="absolute bottom-0 left-1/2 -ml-8 h-12 w-12 rounded-tl-full border-l-2 border-t-2 border-app-border bg-surface-muted"
                    style={{ marginBottom: '-2px' }}
                  />

                  {/* Beds grid */}
                  <div
                    className={`grid gap-4 justify-items-center ${isBunk ? 'grid-cols-2' : 'grid-cols-2'}`}
                  >
                    {bedChunks.map((chunk) => {
                      if (chunk.length === 1) {
                        const bed = chunk[0]
                        return (
                          <div
                            key={bed.id}
                            className="flex h-40 w-16 flex-col items-center justify-between overflow-hidden rounded-sm border border-primary bg-primary/10 shadow-sm"
                          >
                            <div className="flex h-8 w-full items-center justify-center border-b border-primary bg-primary/10">
                              <span className="text-[13px]">🛏️</span>
                            </div>
                            <div className="flex flex-1 items-center justify-center">
                              <span className="text-[22px] font-semibold text-primary">
                                {bed.code}
                              </span>
                            </div>
                            <div className="flex h-8 w-full items-center justify-center gap-1.5 border-t border-primary bg-primary/10 text-primary">
                              <Briefcase size={11} strokeWidth={2.5} />
                              <Laptop size={11} strokeWidth={2.5} />
                            </div>
                          </div>
                        )
                      }

                      const [bed1, bed2] = chunk
                      return (
                        <div
                          key={bed1.id}
                          className="flex h-52 w-[72px] flex-col overflow-hidden rounded-md border-2 border-app-border bg-surface-muted shadow-sm"
                        >
                          {/* Top bed */}
                          <div className="flex flex-1 flex-col items-center justify-between border-b-2 border-app-border bg-secondary/10 p-1.5">
                            <span className="text-[13px] font-bold uppercase tracking-wider text-secondary">
                              Tầng 2
                            </span>
                            <span className="text-[22px] font-semibold text-secondary">
                              {bed2.code}
                            </span>
                            <span className="text-[13px]">🛏️</span>
                          </div>
                          {/* Bottom bed */}
                          <div className="flex flex-1 flex-col items-center justify-between bg-primary/10 p-1.5">
                            <span className="text-[13px] font-bold uppercase tracking-wider text-primary">
                              Tầng 1
                            </span>
                            <span className="text-[22px] font-semibold text-primary">
                              {bed1.code}
                            </span>
                            <div className="flex gap-1 text-primary">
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

            <hr className="border-app-border" />

            {/* Notes */}
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-app">Ghi chú</h3>
              <div className="rounded-lg border border-app-border bg-surface-muted p-3 text-[13px] text-app-muted">
                {room.notes || 'Chưa có ghi chú'}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center text-[13px] text-app-muted mt-4">
            Chưa có lịch sử thay đổi
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      {isEditing ? (
        <div className="border-t border-app-border bg-surface p-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setEditData(room)
              setIsEditing(false)
            }}
            className="flex-1 rounded-lg border border-app-border py-2.5 text-[13px] font-medium text-app transition hover:bg-surface-muted"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="flex-[1.5] rounded-lg bg-primary py-2.5 text-[13px] font-medium text-on-primary transition hover:bg-primary"
          >
            Lưu thay đổi
          </button>
        </div>
      ) : (
        <div className="border-t border-app-border bg-surface p-4 flex flex-col gap-3">
          <button
            type="button"
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-app-border py-2 text-[13px] font-medium text-app transition hover:bg-surface-muted"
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
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-5">
          <p className="mt-0.5 text-sm font-semibold text-app">Thêm phòng mới</p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-6 text-center text-[13px] text-app-muted">
          Chức năng đang được phát triển...
        </div>
      </div>
    </div>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────
export function RoomsPage() {
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [floorFilter, setFloorFilter] = useState('all')
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'empty' | 'maintenance'>('all')
  const [selectedRoom, setSelectedRoom] = useState<RoomRecord | null>(MOCK_ROOMS[0])
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10

  // ── Stats ──
  const total = MOCK_ROOMS.length
  const active = MOCK_ROOMS.filter((r) => r.status === 'active').length
  const empty = MOCK_ROOMS.filter((r) => r.status === 'empty').length
  const maintenance = MOCK_ROOMS.filter((r) => r.status === 'maintenance').length

  // ── Filtering ──
  const buildings = Array.from(new Set(MOCK_ROOMS.map((r) => r.buildingId)))
  const floors = Array.from(
    new Set(
      MOCK_ROOMS.filter((r) => buildingFilter === 'all' || r.buildingId === buildingFilter).map(
        (r) => r.floorId,
      ),
    ),
  )

  const filtered = MOCK_ROOMS.filter((r) => {
    const q = search.toLowerCase()
    return (
      (r.code.toLowerCase().includes(q) || r.buildingName.toLowerCase().includes(q)) &&
      (buildingFilter === 'all' || r.buildingId === buildingFilter) &&
      (floorFilter === 'all' || r.floorId === floorFilter) &&
      (activeTab === 'all' || r.status === activeTab)
    )
  })
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const STAT_CARDS = [
    { value: 180, label: 'Tổng số phòng', sub: 'Trong 5 tòa', accent: 'text-app', bar: null },
    { value: 172, label: 'Đang sử dụng', sub: 'Chiếm: 95,6%', accent: 'text-primary', bar: 95.6 },
    { value: 7, label: 'Phòng trống', sub: 'Chiếm: 4,4%', accent: 'text-success', bar: 4.4 },
    { value: `86,1%`, label: 'Tỷ lệ lấp đầy', sub: '', accent: 'text-app', bar: 86.1 },
  ]

  return (
    <>
      {showAddModal && <AddRoomModal onClose={() => setShowAddModal(false)} />}

      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Page header ── */}
        <div className="flex shrink-0 items-center justify-between">
          <div>
            <h1 className="mt-0.5 text-[22px] font-semibold text-app">Quản lý phòng</h1>
          </div>
          <div className="flex items-center gap-2.5">
            {/* <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-on-primary shadow-sm transition hover:bg-primary"
            >
              <Plus size={14} />
              Thêm phòng
            </button> */}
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
            {/* Stat cards — no icon, clean number focus */}
            <div className="grid grid-cols-4 gap-3">
              {STAT_CARDS.map((card, i) => (
                <div
                  key={i}
                  className="flex flex-col justify-between rounded-xl border border-app-border bg-surface p-4 shadow-sm"
                >
                  <p className="text-[13px] font-semibold text-app-muted">{card.label}</p>
                  <p className={`mt-1 text-[22px] font-semibold ${card.accent}`}>{card.value}</p>
                  {card.bar !== null && (
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-1 rounded-full bg-current opacity-40 transition-all"
                        style={{ width: `${card.bar}%`, color: 'inherit' }}
                      />
                    </div>
                  )}
                  <p className="mt-1.5 text-[13px] text-app-muted">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* Quick actions — pill buttons, no icon box */}
            {/* <div className="flex shrink-0 items-center gap-3 rounded-xl border border-app-border bg-surface px-5 py-3.5 shadow-sm">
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
                <div className="relative flex-1 max-w-xs">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted"
                  />
                  <input
                    type="text"
                    placeholder="Tìm kiếm phòng..."
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      setCurrentPage(1)
                    }}
                    className="w-full rounded-xl border border-app-border bg-surface-muted py-2 pl-8 pr-3 text-[13px] text-app placeholder:text-app-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
                  />
                </div>
                <div className="w-36">
                  <Dropdown
                    value={buildingFilter}
                    onChange={(val) => {
                      setBuildingFilter(val)
                      setCurrentPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'Tất cả tòa' },
                      ...buildings.map((b) => ({ value: b, label: `Tòa ${b}` })),
                    ]}
                  />
                </div>
                <div className="w-36">
                  <Dropdown
                    value={floorFilter}
                    onChange={(val) => {
                      setFloorFilter(val)
                      setCurrentPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'Tất cả tầng' },
                      ...floors.map((f) => ({ value: f, label: `Tầng ${f}` })),
                    ]}
                  />
                </div>
              </div>

              {/* Tabs */}
              <div className="flex shrink-0 border-b border-app-border px-2">
                {(
                  [
                    { id: 'all', label: `Tất cả phòng (${total})` },
                    { id: 'active', label: `Đang sử dụng (${active})` },
                    { id: 'empty', label: `Còn trống (${empty})` },
                    { id: 'maintenance', label: `Đang sửa chữa (${maintenance})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id)
                      setCurrentPage(1)
                    }}
                    className={`px-4 py-3 text-[13px] font-semibold transition ${activeTab === tab.id ? 'border-b-2 border-primary text-primary' : 'text-app-muted hover:text-app'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Table */}
              <div className="flex-1 overflow-x-auto overflow-y-auto">
                <table className="w-full min-w-[700px] text-left text-[13px]">
                  <thead className="sticky top-0 z-10 bg-surface-muted shadow-sm">
                    <tr>
                      <th className="px-5 py-3 font-semibold text-app-muted">STT</th>
                      <th className="px-5 py-3 font-semibold text-app-muted">Mã phòng</th>
                      <th className="px-5 py-3 font-semibold text-app-muted">Loại phòng</th>
                      <th className="px-5 py-3 text-center font-semibold text-app-muted">
                        Số giường
                      </th>
                      <th className="px-5 py-3 font-semibold text-app-muted">Giá phòng (VNĐ)</th>
                      <th className="px-5 py-3 text-center font-semibold text-app-muted">
                        Tình trạng
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-app-border">
                    {paginated.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-app-muted">
                          Không tìm thấy phòng nào.
                        </td>
                      </tr>
                    ) : (
                      paginated.map((room, idx) => {
                        const { label, cls } = STATUS_MAP[room.status]
                        const isSelected = selectedRoom?.id === room.id

                        return (
                          <tr
                            key={room.id}
                            onClick={() => setSelectedRoom(room)}
                            className={`cursor-pointer transition hover:bg-surface-muted ${isSelected ? 'bg-primary/10' : ''}`}
                          >
                            <td className="px-5 py-4 text-app-muted">
                              {(currentPage - 1) * PAGE_SIZE + idx + 1}
                            </td>
                            <td className="px-5 py-4 font-semibold text-primary">{room.code}</td>
                            <td className="px-5 py-4 text-app-muted">{room.type}</td>
                            <td className="px-5 py-4 text-center font-medium text-app-muted">
                              {room.capacity}
                            </td>
                            <td className="px-5 py-4 font-medium text-app-muted">
                              {new Intl.NumberFormat('vi-VN').format(room.price)} đ
                            </td>
                            <td className="px-5 py-4 text-center">
                              <span
                                className={`inline-flex rounded-sm px-2 py-1 text-[13px] font-medium ${cls.replace('ring-1', '')}`}
                              >
                                {label}
                              </span>
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-app-border bg-surface shrink-0 border-t px-5 py-3">
                <Pagination
                  currentPage={currentPage}
                  totalItems={filtered.length}
                  pageSize={PAGE_SIZE}
                  onPageChange={setCurrentPage}
                />
              </div>
            </div>
          </div>

          {/* Right sidebar */}
          {selectedRoom ? (
            <RoomDetailPanel
              key={selectedRoom.id}
              room={selectedRoom}
              onClose={() => setSelectedRoom(null)}
            />
          ) : (
            <div className="flex w-[384px] shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-app-border bg-surface-muted p-5 text-center text-app-muted">
              <span className="mb-2 text-[22px]">🏢</span>
              <p className="text-[13px]">Chọn một phòng để xem chi tiết</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
