import { ChevronLeft, ChevronRight, Download, ExternalLink, Plus, Search, X, Trash2, PlusCircle, Pencil } from 'lucide-react'
import { useState, useEffect } from 'react'
import { MOCK_FLOORS } from '../mocks/floors.mock'
import { Dropdown } from '../../../common/components'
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
  
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<FloorRecord>(floor)

  useEffect(() => {
    setEditData(floor)
    setIsEditing(false)
  }, [floor])

  return (
    <div className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-widest text-slate-400">Chi tiết tầng</p>
          <p className="mt-0.5 text-base font-bold text-slate-900">
            {editData.name} &nbsp;<span className="text-slate-400">·</span>&nbsp; {editData.buildingName}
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
                label: 'Tên tầng',      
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
                label: 'Ký hiệu',     
                value: editData.symbol,
                editable: true,
                renderEdit: () => (
                  <input 
                    type="text"
                    value={editData.symbol}
                    onChange={(e) => setEditData({...editData, symbol: e.target.value})}
                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-blue-500 focus:outline-none"
                  />
                )
              },
              { label: 'Tòa nhà',     value: editData.buildingName },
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
              { label: 'Số giường',   value: `${editData.beds} giường` },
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
              { label: 'Mẫu cấu trúc', value: editData.template },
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
      {isEditing ? (
        <div className="border-t border-slate-100 bg-white p-4 flex gap-2">
          <button
            type="button"
            onClick={() => { setEditData(floor); setIsEditing(false) }}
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
      ) : (
        <div className="border-t border-slate-100 bg-slate-50/50 p-4 flex flex-col gap-3">
          <button
            type="button"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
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
  const [rooms, setRooms] = useState<any[]>([])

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
      }
    ])
  }

  const updateRoom = (id: string, field: string, value: any) => {
    setRooms(rooms.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  const removeRoom = (id: string) => {
    setRooms(rooms.filter((r) => r.id !== id))
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4">
      <div className="flex w-full max-w-4xl max-h-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 py-5">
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

        <div className="flex flex-1 flex-col min-h-0">
          {/* Step indicator */}
          <div className="shrink-0 px-6 pt-6">
            <div className="relative mb-6 flex items-start justify-between max-w-lg mx-auto">
              <div className="absolute left-8 right-8 top-4 h-px bg-slate-200" />
              {steps.map((s) => (
                <div key={s.num} className="relative z-10 flex flex-col items-center gap-1.5 bg-white px-2">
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
                  <span className={`text-[11px] font-semibold ${step >= s.num ? 'text-slate-700' : 'text-slate-400'}`}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Form Content */}
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            {step === 1 && (
              <div className="w-full flex flex-col gap-5">
                <div className="grid grid-cols-2 gap-6">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-600">Chọn tòa nhà <span className="text-red-500">*</span></label>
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
                    <label className="text-xs font-semibold text-slate-600">Trạng thái <span className="text-red-500">*</span></label>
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
                    <label className="text-xs font-semibold text-slate-600">Tên tầng <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={floorName}
                      onChange={(e) => setFloorName(e.target.value)}
                      placeholder="VD: Tầng 7"
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-600">Ký hiệu <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={symbol}
                      onChange={(e) => setSymbol(e.target.value)}
                      placeholder="VD: T7"
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-600">Số phòng dự kiến <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      value={expectedRooms}
                      onChange={(e) => setExpectedRooms(parseInt(e.target.value) || 0)}
                      min={1}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-600">Giá cơ bản / tháng (VNĐ) <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      placeholder="VD: 1500000"
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-600">Loại giường (mặc định) <span className="text-red-500">*</span></label>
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
                    <label className="text-xs font-semibold text-slate-600">Số giường / phòng <span className="text-red-500">*</span></label>
                    <input
                      type="number"
                      value={bedsPerRoom}
                      onChange={(e) => setBedsPerRoom(parseInt(e.target.value) || 0)}
                      min={1}
                      className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/20"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between rounded-xl bg-blue-50 px-4 py-3 border border-blue-100">
                  <p className="text-xs font-medium text-blue-700">Tùy chỉnh thông số chi tiết cho từng phòng. Các thay đổi sẽ được áp dụng khi tạo tầng.</p>
                  <button
                    type="button"
                    onClick={addRoom}
                    className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 shadow-sm border border-blue-200 transition hover:bg-blue-100"
                  >
                    <PlusCircle size={14} /> Thêm phòng
                  </button>
                </div>
                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3 font-semibold text-slate-600 text-xs w-16">STT</th>
                        <th className="px-4 py-3 font-semibold text-slate-600 text-xs">Mã phòng</th>
                        <th className="px-4 py-3 font-semibold text-slate-600 text-xs w-48">Loại giường</th>
                        <th className="px-4 py-3 font-semibold text-slate-600 text-xs w-24">Số giường</th>
                        <th className="px-4 py-3 font-semibold text-slate-600 text-xs w-32">Diện tích (m²)</th>
                        <th className="px-4 py-3 font-semibold text-slate-600 text-xs text-right w-20">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rooms.map((room, idx) => (
                        <tr key={room.id} className="hover:bg-slate-50 transition">
                          <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              value={room.code}
                              onChange={(e) => updateRoom(room.id, 'code', e.target.value)}
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={room.hasBunkBeds ? 'bunk' : 'single'}
                              onChange={(e) => updateRoom(room.id, 'hasBunkBeds', e.target.value === 'bunk')}
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none bg-white"
                            >
                              <option value="single">Giường đơn</option>
                              <option value="bunk">Giường tầng</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              value={room.beds}
                              onChange={(e) => updateRoom(room.id, 'beds', parseInt(e.target.value) || 0)}
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                              min={1}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              value={room.area}
                              onChange={(e) => updateRoom(room.id, 'area', parseInt(e.target.value) || 0)}
                              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                              min={1}
                            />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => removeRoom(room.id)}
                              className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {rooms.length === 0 && (
                    <div className="p-8 text-center text-sm text-slate-500">Chưa có phòng nào. Hãy thêm phòng mới.</div>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="w-full flex flex-col gap-6">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="text-sm font-medium text-slate-500">Tòa nhà</span>
                    <span className="text-sm font-bold text-slate-900">Tòa {building || '---'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="text-sm font-medium text-slate-500">Tên tầng</span>
                    <span className="text-sm font-bold text-slate-900">{floorName || '---'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="text-sm font-medium text-slate-500">Ký hiệu</span>
                    <span className="text-sm font-bold text-slate-900">{symbol || '---'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="text-sm font-medium text-slate-500">Trạng thái</span>
                    <span className="text-sm font-bold text-emerald-600">{status === 'active' ? 'Đang sử dụng' : status}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="text-sm font-medium text-slate-500">Tổng số phòng</span>
                    <span className="text-sm font-bold text-slate-900">{rooms.length} phòng</span>
                  </div>
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-sm font-medium text-slate-500">Tổng sức chứa (giường)</span>
                    <span className="text-sm font-bold text-blue-600">{rooms.reduce((acc, r) => acc + (r.beds || 0), 0)} giường</span>
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs leading-relaxed text-amber-800">
                    <span className="font-bold">Lưu ý:</span> Bạn đang chuẩn bị tạo tầng và danh sách phòng. Hãy kiểm tra kỹ các thông số trước khi xác nhận. Sau khi tạo, bạn vẫn có thể chỉnh sửa từng phòng tại mục Quản lý phòng.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-6 py-4">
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
              onClick={handleNext}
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
  const [search, setSearch]                 = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [statusFilter, setStatusFilter]     = useState('all')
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
                <div className="w-36">
                  <Dropdown
                    value={buildingFilter}
                    onChange={(val) => { setBuildingFilter(val); setCurrentPage(1) }}
                    options={[
                      { value: 'all', label: 'Tất cả tòa' },
                      ...buildings.map(b => ({ value: b, label: `Tòa ${b}` }))
                    ]}
                  />
                </div>
                <div className="w-44">
                  <Dropdown
                    value={statusFilter}
                    onChange={setStatusFilter}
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
                      {['STT', 'Tầng', 'Ký hiệu', 'Tòa nhà', 'Phòng', 'Giường', 'Giá cơ bản', 'Trạng thái', 'Mẫu cấu trúc'].map((col) => (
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

                        <td className="px-4 py-3 text-slate-600 font-medium">
                          {new Intl.NumberFormat('vi-VN').format(floor.baseRoomPrice)} đ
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
