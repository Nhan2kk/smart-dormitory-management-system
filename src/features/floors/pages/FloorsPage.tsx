import { ChevronLeft, ChevronRight, Download, ExternalLink, Plus, Search, X } from 'lucide-react'
import { useState } from 'react'
import { MOCK_FLOORS } from '../mocks/floors.mock'
import type { FloorRecord } from '../../buildings/types/building.type'

// Room codes displayed in the floor grid
const ROOM_CODES = ['A101', 'A102', 'A103', 'A104', 'A105', 'A106', 'A107', 'A108', 'A109', 'A110', 'A111', 'A112']

// ─── Helpers ───────────────────────────────────────────────────────────────
const STATUS_MAP: Record<FloorRecord['status'], { label: string; cls: string; dotCls: string }> = {
  active:      { label: 'Đang sử dụng', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200', dotCls: 'bg-emerald-500' },
  empty:       { label: 'Trống',         cls: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200', dotCls: 'bg-sky-500' },
  maintenance: { label: 'Bảo trì',       cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200', dotCls: 'bg-amber-500' },
  disabled:    { label: 'Vô hiệu',       cls: 'bg-slate-50 text-slate-700 ring-1 ring-slate-200', dotCls: 'bg-slate-500' },
}

function StatusBadge({ status }: { status: FloorRecord['status'] }) {
  const { label, cls } = STATUS_MAP[status]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>{label}</span>
}

function StatusDropdown({
  status,
  onChange,
}: {
  status: FloorRecord['status']
  onChange: (s: FloorRecord['status']) => void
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
            {(Object.keys(STATUS_MAP) as Array<FloorRecord['status']>).map((key) => {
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
function FloorDetailPanel({ floor, onClose }: { floor: FloorRecord; onClose: () => void }) {
  const [currentStatus, setCurrentStatus] = useState(floor.status)
  const occupancyPct = currentStatus === 'maintenance' || currentStatus === 'disabled' ? 0 : floor.occupancyRate

  return (
    <div className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-slate-400">Chi tiết tầng</p>
          <p className="mt-0.5 text-base font-bold text-slate-900">
            {floor.name} &nbsp;<span className="text-slate-400">·</span>&nbsp; {floor.buildingName}
          </p>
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
          <StatusDropdown status={currentStatus} onChange={setCurrentStatus} />
        </div>

        {/* Stat chips */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { value: floor.rooms,  label: 'Phòng' },
            { value: floor.beds,   label: 'Giường' },
            { value: 2,            label: 'Loại phòng' },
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
            <span className="text-sm font-bold text-slate-800">
              {floor.status === 'maintenance' ? '—' : `${occupancyPct}%`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-2 rounded-full bg-slate-800 transition-all duration-500"
              style={{ width: `${occupancyPct}%` }}
            />
          </div>
        </div>

        {/* Info list */}
        <div className="flex flex-col divide-y divide-slate-100 rounded-xl border border-slate-100">
          {[
            { label: 'Ký hiệu',     value: floor.symbol },
            { label: 'Tòa nhà',     value: floor.buildingName },
            { label: 'Số phòng',    value: `${floor.rooms} phòng` },
            { label: 'Số giường',   value: `${floor.beds} giường` },
            { label: 'Mẫu cấu trúc', value: floor.template },
          ].map((row) => (
            <div key={row.label} className="flex items-center justify-between px-4 py-2.5">
              <span className="text-xs text-slate-500">{row.label}</span>
              <span className="text-xs font-semibold text-slate-700">{row.value}</span>
            </div>
          ))}
        </div>

        {/* Room grid */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Sơ đồ phòng</span>
            <button type="button" className="flex items-center gap-1 text-[11px] font-medium text-slate-500 transition hover:text-slate-800">
              Xem chi tiết <ExternalLink size={11} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-100 bg-slate-50 p-3">
            {ROOM_CODES.map((code) => (
              <div
                key={code}
                className="flex items-center justify-center rounded-lg border border-blue-100 bg-white py-1.5 text-[10px] font-bold tracking-wide text-blue-800 transition hover:border-blue-300 hover:bg-blue-50"
              >
                {code}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      <div className="border-t border-slate-100 bg-slate-50/50 p-4">
        <div className="mb-2.5">
          <button
            type="button"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
          >
            Áp dụng cho tất cả tầng
          </button>
        </div>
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
            className="flex-1 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
          >
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Add floor modal ────────────────────────────────────────────────────────
function AddFloorModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(1)

  const steps = [
    { num: 1, label: 'Thông tin tầng' },
    { num: 2, label: 'Chọn cấu trúc' },
    { num: 3, label: 'Xác nhận' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div>
            <p className="mt-0.5 text-lg font-bold text-slate-900">Thêm tầng mới</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-6">
          {/* Step indicator */}
          <div className="relative mb-7 flex items-start justify-between">
            <div className="absolute left-4 right-4 top-4 h-px bg-slate-200" />
            {steps.map((s) => (
              <div key={s.num} className="relative z-10 flex flex-col items-center gap-1.5 bg-white px-1">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all ${
                    step > s.num
                      ? 'bg-slate-900 text-white'
                      : step === s.num
                        ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20'
                        : 'border-2 border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  {step > s.num ? '✓' : s.num}
                </div>
                <span className={`text-[10px] font-semibold ${step >= s.num ? 'text-slate-700' : 'text-slate-400'}`}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* Form fields */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600">
                Chọn tòa nhà <span className="text-red-500">*</span>
              </label>
              <select className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/20">
                <option value="">— Chọn tòa nhà —</option>
                {['A', 'B', 'C', 'D', 'E'].map((b) => (
                  <option key={b} value={b}>Tòa {b}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Tên tầng <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: Tầng 7"
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Ký hiệu <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: T7"
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Số phòng <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  placeholder="VD: 12"
                  min={1}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Giường / phòng <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  placeholder="VD: 6"
                  min={1}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100"
          >
            Hủy bỏ
          </button>
          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
              >
                <ChevronLeft size={14} /> Quay lại
              </button>
            )}
            <button
              type="button"
              onClick={() => (step < 3 ? setStep((s) => s + 1) : onClose())}
              className="flex items-center gap-1 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              {step === 3 ? 'Xác nhận tạo' : <>Tiếp theo <ChevronRight size={14} /></>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ──────────────────────────────────────────────────────────────
export function FloorsPage() {
  const [search, setSearch]               = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [activeTab, setActiveTab]         = useState<'all' | 'active' | 'empty' | 'maintenance' | 'disabled'>('all')
  const [selectedFloor, setSelectedFloor] = useState<FloorRecord | null>(MOCK_FLOORS[0])
  const [showAddModal, setShowAddModal]   = useState(false)
  const [currentPage, setCurrentPage]     = useState(1)
  const PAGE_SIZE = 10

  // ── Stats ──
  const total       = MOCK_FLOORS.length
  const active      = MOCK_FLOORS.filter((f) => f.status === 'active').length
  const empty       = MOCK_FLOORS.filter((f) => f.status === 'empty').length
  const maintenance = MOCK_FLOORS.filter((f) => f.status === 'maintenance').length
  const disabled    = MOCK_FLOORS.filter((f) => f.status === 'disabled').length
  const avgOcc      = total > 0
    ? (MOCK_FLOORS.reduce((s, f) => s + f.occupancyRate, 0) / total).toFixed(1)
    : '0.0'

  const buildings = Array.from(new Set(MOCK_FLOORS.map((f) => f.buildingId)))

  // ── Filter ──
  const filtered = MOCK_FLOORS.filter((f) => {
    const q = search.toLowerCase()
    return (
      (f.name.toLowerCase().includes(q) || f.symbol.toLowerCase().includes(q) || f.buildingName.toLowerCase().includes(q)) &&
      (buildingFilter === 'all' || f.buildingId === buildingFilter) &&
      (activeTab === 'all' || f.status === activeTab)
    )
  })
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paginated  = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const STAT_CARDS = [
    { value: total,       label: 'Tổng số tầng',      sub: 'Trong 5 tòa',                               accent: 'text-slate-800',   bar: null },
    { value: active,      label: 'Đang sử dụng',       sub: `${((active / total) * 100).toFixed(0)}%`,   accent: 'text-emerald-600', bar: (active / total) * 100 },
    { value: empty,       label: 'Tầng trống',          sub: `${((empty / total) * 100).toFixed(0)}%`,    accent: 'text-sky-600',     bar: (empty / total) * 100 },
    { value: maintenance, label: 'Đang bảo trì',        sub: `${((maintenance / total) * 100).toFixed(0)}%`, accent: 'text-amber-600', bar: (maintenance / total) * 100 },
    { value: `${avgOcc}%`, label: 'Lấp đầy trung bình', sub: 'Tất cả tầng',                              accent: 'text-slate-800',   bar: parseFloat(avgOcc) },
  ]

  const QUICK_ACTIONS = [
    { label: 'Thêm tầng mới',  desc: 'Tạo tầng trong tòa nhà',      action: () => setShowAddModal(true) },
    { label: 'Quản lý phòng',  desc: 'Xem & chỉnh sửa phòng',       action: () => {} },
    { label: 'Quản lý giường', desc: 'Danh sách và tình trạng',      action: () => {} },
    { label: 'Sơ đồ tổng thể', desc: 'Bản đồ bố trí ký túc xá',     action: () => {} },
  ]

  return (
    <>
      {showAddModal && <AddFloorModal onClose={() => setShowAddModal(false)} />}

      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Page header ── */}
        <div className="flex shrink-0 items-center justify-between">
          <div>
            <h1 className="mt-0.5 text-[22px] font-extrabold text-slate-900">Quản lý tầng</h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700"
            >
              <Plus size={14} />
              Thêm tầng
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
            <div className="grid grid-cols-5 gap-3">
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
                    placeholder="Tìm kiếm tầng..."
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
                <select className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 focus:outline-none focus:ring-2 focus:ring-slate-900/20">
                  <option>Tất cả trạng thái</option>
                  <option>Đang sử dụng</option>
                  <option>Trống</option>
                  <option>Bảo trì</option>
                </select>
              </div>

              {/* Tabs */}
              <div className="flex shrink-0 border-b border-slate-100 px-2">
                {([
                  { id: 'all',    label: `Tất cả (${total})` },
                  { id: 'active', label: `Đang sử dụng (${active})` },
                  { id: 'empty',  label: `Trống (${empty})` },
                  { id: 'maintenance', label: `Bảo trì (${maintenance})` },
                  { id: 'disabled', label: `Vô hiệu (${disabled})` },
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
                      {['#', 'Tầng', 'Ký hiệu', 'Tòa nhà', 'Phòng', 'Giường', 'Lấp đầy', 'Trạng thái', 'Mẫu cấu trúc'].map((col) => (
                        <th key={col} className="px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-wide text-slate-400">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {paginated.map((floor, idx) => (
                      <tr
                        key={floor.id}
                        onClick={() => setSelectedFloor(floor)}
                        className={`cursor-pointer border-b border-slate-50 transition-colors last:border-0 hover:bg-slate-50 ${selectedFloor?.id === floor.id ? 'bg-slate-50' : ''}`}
                      >
                        <td className="px-4 py-3 text-xs text-slate-400">
                          {(currentPage - 1) * PAGE_SIZE + idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-slate-900">{floor.name}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                            {floor.symbol}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{floor.buildingName}</td>
                        <td className="px-4 py-3 text-center text-slate-600">{floor.rooms}</td>
                        <td className="px-4 py-3 text-center text-slate-600">{floor.beds}</td>
                        <td className="px-4 py-3">
                          {floor.status === 'maintenance' ? (
                            <span className="text-slate-300">—</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-1.5 rounded-full bg-slate-800"
                                  style={{ width: `${floor.occupancyRate}%` }}
                                />
                              </div>
                              <span className="min-w-[38px] text-right text-xs font-semibold text-slate-600">
                                {floor.occupancyRate}%
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={floor.status} />
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400">{floor.template}</td>
                      </tr>
                    ))}
                    {paginated.length === 0 && (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-sm text-slate-400">
                          Không tìm thấy tầng nào phù hợp.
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
                  {Math.min((currentPage - 1) * PAGE_SIZE + 1, filtered.length)}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} / {filtered.length} tầng
                </p>
              </div>
            </div>
          </div>

          {/* Right: detail panel */}
          {selectedFloor && (
            <FloorDetailPanel floor={selectedFloor} onClose={() => setSelectedFloor(null)} />
          )}
        </div>
      </div>
    </>
  )
}
