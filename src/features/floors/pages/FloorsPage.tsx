import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Plus,
  Search,
  X,
  Trash2,
  PlusCircle,
  Pencil,
} from 'lucide-react'
import { useState } from 'react'
import { MOCK_FLOORS } from '../../../mocks/floors.mock'
import { Dropdown, Pagination } from '../../../common/components'
import type { FloorRecord } from '../../../common/types'

// Room codes displayed in the floor grid
const ROOM_CODES = [
  'A101',
  'A102',
  'A103',
  'A104',
  'A105',
  'A106',
  'A107',
  'A108',
  'A109',
  'A110',
  'A111',
  'A112',
]

// ─── Helpers ───────────────────────────────────────────────────────────────
const STATUS_MAP: Record<FloorRecord['status'], { label: string; cls: string; dotCls: string }> = {
  active: {
    label: 'Đang sử dụng',
    cls: 'bg-success/10 text-success ring-1 ring-success/30',
    dotCls: 'bg-success/100',
  },
  empty: {
    label: 'Trống',
    cls: 'bg-secondary/10 text-secondary ring-1 ring-secondary/30',
    dotCls: 'bg-secondary/100',
  },
  maintenance: {
    label: 'Bảo trì',
    cls: 'bg-warning/10 text-warning ring-1 ring-warning/30',
    dotCls: 'bg-warning/100',
  },
  disabled: {
    label: 'Vô hiệu',
    cls: 'bg-surface-muted text-app ring-1 ring-app-border',
    dotCls: 'bg-surface-muted0',
  },
}

function StatusBadge({ status }: { status: FloorRecord['status'] }) {
  const { label, cls } = STATUS_MAP[status]
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${cls}`}
    >
      {label}
    </span>
  )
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

// ─── Detail panel ──────────────────────────────────────────────────────────
function FloorDetailPanel({ floor, onClose }: { floor: FloorRecord; onClose: () => void }) {
  const [currentStatus, setCurrentStatus] = useState(floor.status)
  const occupancyPct =
    currentStatus === 'maintenance' || currentStatus === 'disabled' ? 0 : floor.occupancyRate

  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<FloorRecord>(floor)

  return (
    <div className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-app">Chi tiết tầng</p>
          <p className="mt-0.5 text-[13px] text-app-muted">
            {editData.name} &nbsp;<span className="text-app-muted">·</span>&nbsp;{' '}
            {editData.buildingName}
          </p>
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
          <StatusDropdown status={currentStatus} onChange={setCurrentStatus} />
        </div>

        {/* Stat chips */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { value: floor.rooms, label: 'Phòng' },
            { value: floor.beds, label: 'Giường' },
            { value: 2, label: 'Loại phòng' },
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
            <span className="text-[13px] font-bold text-app">
              {floor.status === 'maintenance' ? '—' : `${occupancyPct}%`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-2 rounded-full bg-primary transition-all duration-500"
              style={{ width: `${occupancyPct}%` }}
            />
          </div>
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
                label: 'Tên tầng',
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
                label: 'Ký hiệu',
                value: editData.symbol,
                editable: true,
                renderEdit: () => (
                  <input
                    type="text"
                    value={editData.symbol}
                    onChange={(e) => setEditData({ ...editData, symbol: e.target.value })}
                    className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                  />
                ),
              },
              { label: 'Tòa nhà', value: editData.buildingName },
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
              { label: 'Số giường', value: `${editData.beds} giường` },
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
              { label: 'Mẫu cấu trúc', value: editData.template },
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

        {/* Room grid */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-sm font-semibold text-app">Sơ đồ phòng</span>
            <button
              type="button"
              className="flex items-center gap-1 text-[13px] font-medium text-app-muted transition hover:text-app"
            >
              Xem chi tiết <ExternalLink size={11} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-app-border bg-surface-muted p-3">
            {ROOM_CODES.map((code) => (
              <div
                key={code}
                className="flex items-center justify-center rounded-lg border border-primary bg-surface py-1.5 text-[13px] font-bold tracking-wide text-primary transition hover:border-primary hover:bg-primary/10"
              >
                {code}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Footer ── */}
      {isEditing ? (
        <div className="border-t border-app-border bg-surface p-4 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setEditData(floor)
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
      ) : (
        <div className="border-t border-app-border bg-surface-muted p-4 flex flex-col gap-3">
          <button
            type="button"
            className="w-full rounded-lg border border-app-border bg-surface py-2 text-[13px] font-semibold text-app-muted transition hover:bg-surface-muted"
          >
            Áp dụng cho tất cả tầng
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Add floor modal ────────────────────────────────────────────────────────
function AddFloorModal({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState(1)

  // Step 1 states
  const [building, setBuilding] = useState('')
  const [floorName, setFloorName] = useState('')
  const [symbol, setSymbol] = useState('')
  const [status, setStatus] = useState('active')
  const [expectedRooms, setExpectedRooms] = useState(10)
  const [bedsPerRoom, setBedsPerRoom] = useState(6)
  const [bedType, setBedType] = useState('single')

  // Step 2 states
  type DraftRoom = {
    id: string
    code: string
    beds: number
    hasBunkBeds: boolean
    area: number
  }

  const [rooms, setRooms] = useState<DraftRoom[]>([])

  const steps = [
    { num: 1, label: 'Thông tin tầng' },
    { num: 2, label: 'Sơ đồ phòng' },
    { num: 3, label: 'Xác nhận' },
  ]

  const handleNext = () => {
    if (step === 1) {
      if (rooms.length === 0 || rooms.length !== expectedRooms) {
        const newRooms = Array.from({ length: expectedRooms }).map((_, i) => ({
          id: String(Date.now() + i),
          code: `${building ? building + '-' : ''}${symbol ? symbol + '-' : ''}${(i + 1).toString().padStart(2, '0')}`,
          beds: bedsPerRoom,
          hasBunkBeds: bedType === 'bunk',
          area: 25,
        }))
        setRooms(newRooms)
      }
      setStep(2)
    } else if (step === 2) {
      setStep(3)
    } else {
      onClose()
    }
  }

  const addRoom = () => {
    setRooms([
      ...rooms,
      {
        id: String(Date.now()),
        code: `${building ? building + '-' : ''}${symbol ? symbol + '-' : ''}${(rooms.length + 1).toString().padStart(2, '0')}`,
        beds: bedsPerRoom,
        hasBunkBeds: bedType === 'bunk',
        area: 25,
      },
    ])
  }

  const updateRoom = <K extends keyof DraftRoom>(id: string, field: K, value: DraftRoom[K]) => {
    setRooms(rooms.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  const removeRoom = (id: string) => {
    setRooms(rooms.filter((r) => r.id !== id))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="flex w-full max-w-4xl max-h-full flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-app-border px-5 py-5">
          <div>
            <p className="mt-0.5 text-sm font-semibold text-app">Thêm tầng mới</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex flex-1 flex-col min-h-0">
          {/* Step indicator */}
          <div className="shrink-0 px-5 pt-5">
            <div className="relative mb-5 flex items-start justify-between max-w-lg mx-auto">
              <div className="absolute left-8 right-8 top-4 h-px bg-surface-muted" />
              {steps.map((s) => (
                <div
                  key={s.num}
                  className="relative z-10 flex flex-col items-center gap-1.5 bg-surface px-2"
                >
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-bold transition-all ${
                      step > s.num
                        ? 'bg-primary text-on-primary'
                        : step === s.num
                          ? 'bg-primary text-on-primary shadow-lg shadow-slate-900/20'
                          : 'border-2 border-app-border bg-surface text-app-muted'
                    }`}
                  >
                    {step > s.num ? '✓' : s.num}
                  </div>
                  <span
                    className={`text-[13px] font-semibold ${step >= s.num ? 'text-app' : 'text-app-muted'}`}
                  >
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Form Content */}
          <div className="flex-1 overflow-y-auto px-5 pb-5">
            {step === 1 && (
              <div className="w-full flex flex-col gap-5">
                <div className="grid grid-cols-2 gap-5">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      Chọn tòa nhà <span className="text-danger">*</span>
                    </label>
                    <Dropdown
                      value={building}
                      onChange={setBuilding}
                      options={[
                        { value: '', label: '— Chọn tòa nhà —' },
                        { value: 'A', label: 'Tòa A' },
                        { value: 'B', label: 'Tòa B' },
                        { value: 'C', label: 'Tòa C' },
                      ]}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      Trạng thái <span className="text-danger">*</span>
                    </label>
                    <Dropdown
                      value={status}
                      onChange={setStatus}
                      options={[
                        { value: 'active', label: 'Đang sử dụng' },
                        { value: 'empty', label: 'Trống' },
                        { value: 'maintenance', label: 'Bảo trì' },
                      ]}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      Tên tầng <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={floorName}
                      onChange={(e) => setFloorName(e.target.value)}
                      placeholder="VD: Tầng 7"
                      className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      Ký hiệu <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={symbol}
                      onChange={(e) => setSymbol(e.target.value)}
                      placeholder="VD: T7"
                      className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      Số phòng dự kiến <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      value={expectedRooms}
                      onChange={(e) => setExpectedRooms(parseInt(e.target.value) || 0)}
                      min={1}
                      className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      Giá cơ bản / tháng (VNĐ) <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      placeholder="VD: 1500000"
                      className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      Loại giường (mặc định) <span className="text-danger">*</span>
                    </label>
                    <Dropdown
                      value={bedType}
                      onChange={setBedType}
                      placement="top"
                      options={[
                        { value: 'single', label: 'Giường đơn' },
                        { value: 'bunk', label: 'Giường tầng' },
                      ]}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      Số giường / phòng <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      value={bedsPerRoom}
                      onChange={(e) => setBedsPerRoom(parseInt(e.target.value) || 0)}
                      min={1}
                      className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between rounded-xl bg-primary/10 px-4 py-3 border border-primary">
                  <p className="text-[13px] font-medium text-primary">
                    Tùy chỉnh thông số chi tiết cho từng phòng. Các thay đổi sẽ được áp dụng khi tạo
                    tầng.
                  </p>
                  <button
                    type="button"
                    onClick={addRoom}
                    className="flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-[13px] font-semibold text-primary shadow-sm border border-primary transition hover:bg-primary/10"
                  >
                    <PlusCircle size={14} /> Thêm phòng
                  </button>
                </div>
                <div className="rounded-xl border border-app-border overflow-hidden">
                  <table className="w-full text-left text-[13px] whitespace-nowrap">
                    <thead className="bg-surface-muted border-b border-app-border">
                      <tr>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] w-16">
                          STT
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px]">
                          Mã phòng
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] w-48">
                          Loại giường
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] w-24">
                          Số giường
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] w-32">
                          Diện tích (m²)
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] text-right w-20">
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-app-border">
                      {rooms.map((room, idx) => (
                        <tr key={room.id} className="hover:bg-surface-muted transition">
                          <td className="px-4 py-3 text-app-muted">{idx + 1}</td>
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              value={room.code}
                              onChange={(e) => updateRoom(room.id, 'code', e.target.value)}
                              className="w-full rounded-lg border border-app-border px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={room.hasBunkBeds ? 'bunk' : 'single'}
                              onChange={(e) =>
                                updateRoom(room.id, 'hasBunkBeds', e.target.value === 'bunk')
                              }
                              className="w-full rounded-lg border border-app-border px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none bg-surface"
                            >
                              <option value="single">Giường đơn</option>
                              <option value="bunk">Giường tầng</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              value={room.beds}
                              onChange={(e) =>
                                updateRoom(room.id, 'beds', parseInt(e.target.value) || 0)
                              }
                              className="w-full rounded-lg border border-app-border px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none"
                              min={1}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              value={room.area}
                              onChange={(e) =>
                                updateRoom(room.id, 'area', parseInt(e.target.value) || 0)
                              }
                              className="w-full rounded-lg border border-app-border px-3 py-1.5 text-[13px] focus:border-primary focus:outline-none"
                              min={1}
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => removeRoom(room.id)}
                              className="p-1.5 text-app-muted hover:text-danger hover:bg-danger/10 rounded-lg transition"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rooms.length === 0 && (
                    <div className="p-8 text-center text-[13px] text-app-muted">
                      Chưa có phòng nào. Hãy thêm phòng mới.
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="w-full flex flex-col gap-5">
                <div className="rounded-xl border border-app-border bg-surface-muted p-5 flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">Tòa nhà</span>
                    <span className="text-[13px] font-bold text-app">Tòa {building || '---'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">Tên tầng</span>
                    <span className="text-[13px] font-bold text-app">{floorName || '---'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">Ký hiệu</span>
                    <span className="text-[13px] font-bold text-app">{symbol || '---'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">Trạng thái</span>
                    <span className="text-[13px] font-bold text-success">
                      {status === 'active' ? 'Đang sử dụng' : status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">Tổng số phòng</span>
                    <span className="text-[13px] font-bold text-app">{rooms.length} phòng</span>
                  </div>
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-[13px] font-medium text-app-muted">
                      Tổng sức chứa (giường)
                    </span>
                    <span className="text-[13px] font-bold text-primary">
                      {rooms.reduce((acc, r) => acc + (r.beds || 0), 0)} giường
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-warning bg-warning/10 p-4">
                  <p className="text-[13px] leading-relaxed text-warning">
                    <span className="font-bold">Lưu ý:</span> Bạn đang chuẩn bị tạo tầng và danh
                    sách phòng. Hãy kiểm tra kỹ các thông số trước khi xác nhận. Sau khi tạo, bạn
                    vẫn có thể chỉnh sửa từng phòng tại mục Quản lý phòng.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between border-t border-app-border bg-surface-muted px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
          >
            Hủy bỏ
          </button>
          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1 rounded-lg border border-app-border bg-surface px-4 py-2 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
              >
                <ChevronLeft size={14} /> Quay lại
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1 rounded-lg bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary"
            >
              {step === 3 ? (
                'Xác nhận tạo'
              ) : (
                <>
                  Tiếp theo <ChevronRight size={14} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ──────────────────────────────────────────────────────────────
export function FloorsPage() {
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [activeTab, setActiveTab] = useState<
    'all' | 'active' | 'empty' | 'maintenance' | 'disabled'
  >('all')
  const [selectedFloor, setSelectedFloor] = useState<FloorRecord | null>(MOCK_FLOORS[0])
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10

  // ── Stats ──
  const total = MOCK_FLOORS.length
  const active = MOCK_FLOORS.filter((f) => f.status === 'active').length
  const empty = MOCK_FLOORS.filter((f) => f.status === 'empty').length
  const maintenance = MOCK_FLOORS.filter((f) => f.status === 'maintenance').length
  const disabled = MOCK_FLOORS.filter((f) => f.status === 'disabled').length
  const avgOcc =
    total > 0 ? (MOCK_FLOORS.reduce((s, f) => s + f.occupancyRate, 0) / total).toFixed(1) : '0.0'

  const buildings = Array.from(new Set(MOCK_FLOORS.map((f) => f.buildingId)))

  // ── Filter ──
  const filtered = MOCK_FLOORS.filter((f) => {
    const q = search.toLowerCase()
    return (
      (f.name.toLowerCase().includes(q) ||
        f.symbol.toLowerCase().includes(q) ||
        f.buildingName.toLowerCase().includes(q)) &&
      (buildingFilter === 'all' || f.buildingId === buildingFilter) &&
      (activeTab === 'all' || f.status === activeTab)
    )
  })
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const STAT_CARDS = [
    { value: total, label: 'Tổng số tầng', sub: 'Trong 5 tòa', accent: 'text-app', bar: null },
    {
      value: active,
      label: 'Đang sử dụng',
      sub: `${((active / total) * 100).toFixed(0)}%`,
      accent: 'text-success',
      bar: (active / total) * 100,
    },
    {
      value: empty,
      label: 'Tầng trống',
      sub: `${((empty / total) * 100).toFixed(0)}%`,
      accent: 'text-secondary',
      bar: (empty / total) * 100,
    },
    {
      value: maintenance,
      label: 'Đang bảo trì',
      sub: `${((maintenance / total) * 100).toFixed(0)}%`,
      accent: 'text-warning',
      bar: (maintenance / total) * 100,
    },
    {
      value: `${avgOcc}%`,
      label: 'Lấp đầy trung bình',
      sub: 'Tất cả tầng',
      accent: 'text-app',
      bar: parseFloat(avgOcc),
    },
  ]

  return (
    <>
      {showAddModal && <AddFloorModal onClose={() => setShowAddModal(false)} />}

      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Page header ── */}
        <div className="flex shrink-0 items-center justify-between">
          <div>
            <h1 className="mt-0.5 text-[22px] font-semibold text-app">Quản lý tầng</h1>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-on-primary shadow-sm transition hover:bg-primary"
            >
              <Plus size={14} />
              Thêm tầng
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
            {/* Stat cards — no icon, clean number focus */}
            <div className="grid grid-cols-5 gap-3">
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
                    placeholder="Tìm kiếm tầng..."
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
                <div className="w-44">
                  <Dropdown
                    value={statusFilter}
                    onChange={(value) => {
                      setStatusFilter(value)
                      setCurrentPage(1)
                    }}
                    options={[
                      { value: 'all', label: 'Tất cả trạng thái' },
                      { value: 'active', label: 'Đang sử dụng' },
                      { value: 'empty', label: 'Trống' },
                      { value: 'maintenance', label: 'Bảo trì' },
                    ]}
                  />
                </div>
              </div>

              {/* Tabs */}
              <div className="flex shrink-0 border-b border-app-border px-2">
                {(
                  [
                    { id: 'all', label: `Tất cả (${total})` },
                    { id: 'active', label: `Đang sử dụng (${active})` },
                    { id: 'empty', label: `Trống (${empty})` },
                    { id: 'maintenance', label: `Bảo trì (${maintenance})` },
                    { id: 'disabled', label: `Vô hiệu (${disabled})` },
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
                        'Tầng',
                        'Ký hiệu',
                        'Tòa nhà',
                        'Phòng',
                        'Giường',
                        'Giá cơ bản',
                        'Trạng thái',
                        'Mẫu cấu trúc',
                      ].map((col) => (
                        <th
                          key={col}
                          className="px-4 py-2.5 text-left text-[13px] font-bold uppercase tracking-wide text-app-muted"
                        >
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
                        className={`cursor-pointer border-b border-app-border transition-colors last:border-0 hover:bg-surface-muted ${selectedFloor?.id === floor.id ? 'bg-surface-muted' : ''}`}
                      >
                        <td className="px-4 py-3 text-[13px] text-app-muted">
                          {(currentPage - 1) * PAGE_SIZE + idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-app">{floor.name}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[13px] font-bold text-app-muted">
                            {floor.symbol}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-app-muted">{floor.buildingName}</td>
                        <td className="px-4 py-3 text-center text-app-muted">{floor.rooms}</td>
                        <td className="px-4 py-3 text-center text-app-muted">{floor.beds}</td>

                        <td className="px-4 py-3 text-app-muted font-medium">
                          {new Intl.NumberFormat('vi-VN').format(floor.baseRoomPrice)} đ
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={floor.status} />
                        </td>
                        <td className="px-4 py-3 text-[13px] text-app-muted">{floor.template}</td>
                      </tr>
                    ))}
                    {paginated.length === 0 && (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-[13px] text-app-muted">
                          Không tìm thấy tầng nào phù hợp.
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
          {selectedFloor && (
            <FloorDetailPanel
              key={selectedFloor.id}
              floor={selectedFloor}
              onClose={() => setSelectedFloor(null)}
            />
          )}
        </div>
      </div>
    </>
  )
}
