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
  Loader2,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Dropdown, Pagination, PermissionGate } from '../../../common/components'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'
import { PERMISSIONS } from '../../../common/constants/permissions'
import type { FloorRecord } from '../../../common/types'
import { useFloors } from '../hooks/useFloors'
import { floorApi } from '../api/floor.api'
import { roomApi } from '../../rooms/api/room.api'
import { useBuildings } from '../../buildings/hooks/useBuildings'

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
const STATUS_MAP = (
  t: any,
): Record<FloorRecord['status'], { label: string; cls: string; dotCls: string }> => ({
  active: {
    label: t('facilities.floors.active'),
    cls: 'bg-success/10 text-success ring-1 ring-success/30',
    dotCls: 'bg-success/100',
  },
  empty: {
    label: t('facilities.floors.empty'),
    cls: 'bg-secondary/10 text-secondary ring-1 ring-secondary/30',
    dotCls: 'bg-secondary/100',
  },
  maintenance: {
    label: t('facilities.floors.maintenance'),
    cls: 'bg-warning/10 text-warning ring-1 ring-warning/30',
    dotCls: 'bg-warning/100',
  },
  disabled: {
    label: t('facilities.floors.disabled'),
    cls: 'bg-surface-muted text-app ring-1 ring-app-border',
    dotCls: 'bg-surface-muted0',
  },
})

function StatusBadge({ status }: { status: FloorRecord['status'] }) {
  const { t } = useTranslation()
  const { label, cls } = STATUS_MAP(t)[status]
  return <span className={`status-badge text-[13px] ${cls}`}>{label}</span>
}

function StatusDropdown({
  status,
  onChange,
}: {
  status: FloorRecord['status']
  onChange: (s: FloorRecord['status']) => void
}) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const current = STATUS_MAP(t)[status]

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`status-badge gap-2 text-[13px] transition hover:opacity-80 ${current.cls}`}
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
            {(Object.keys(STATUS_MAP(t)) as Array<FloorRecord['status']>).map((key) => {
              const item = STATUS_MAP(t)[key]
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
function FloorDetailPanel({
  floor,
  onClose,
  onUpdated,
  onDeleted,
}: {
  floor: FloorRecord
  onClose: () => void
  onUpdated: () => void
  onDeleted: () => void
}) {
  const { t } = useTranslation()
  const [currentStatus, setCurrentStatus] = useState(floor.status)
  const occupancyPct =
    currentStatus === 'maintenance' || currentStatus === 'disabled' ? 0 : floor.occupancyRate

  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<FloorRecord>(floor)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setEditData(floor)
    setCurrentStatus(floor.status)
  }, [floor])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await floorApi.update(floor.id, {
        name: editData.name,
        symbol: editData.symbol,
        baseRoomPrice: editData.baseRoomPrice,
      })
      onUpdated()
      setIsEditing(false)
    } catch (e: any) {
      alert(e.message || 'Lỗi khi cập nhật tầng')
    } finally {
      setIsSaving(false)
    }
  }

  const handleStatusChange = async (newStatus: FloorRecord['status']) => {
    try {
      await floorApi.update(floor.id, { status: newStatus })
      setCurrentStatus(newStatus)
      onUpdated()
    } catch (e: any) {
      alert(e.message || 'Lỗi khi cập nhật trạng thái')
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(t('facilities.floors.detailPanel.deleteConfirm'))) return
    try {
      await floorApi.remove(floor.id)
      onDeleted()
    } catch (e: any) {
      alert(e.message || 'Lỗi khi xóa tầng')
    }
  }

  return (
    <div className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-app">
            {t('facilities.floors.detailPanel.title')}
          </p>
          <p className="mt-0.5 text-[13px] text-app-muted">
            {editData.name} &nbsp;<span className="text-app-muted">·</span>&nbsp;{' '}
            {editData.buildingName}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
            <button
              type="button"
              onClick={handleDelete}
              className="flex h-8 w-8 items-center justify-center rounded-full text-danger transition hover:bg-danger/10"
              title={t('facilities.floors.detailPanel.delete')}
            >
              <Trash2 size={15} />
            </button>
          </PermissionGate>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted hover:text-app-muted"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        {/* Status row */}
        <div className="flex items-center justify-between">
          <span className="text-[13px] text-app-muted">
            {t('facilities.floors.detailPanel.status')}
          </span>
          <PermissionGate
            permission={PERMISSIONS.FACILITY_MANAGE}
            fallback={<StatusBadge status={currentStatus} />}
          >
            <StatusDropdown status={currentStatus} onChange={handleStatusChange} />
          </PermissionGate>
        </div>

        {/* Stat chips */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { value: floor.rooms, label: t('facilities.floors.detailPanel.rooms') },
            { value: floor.beds, label: t('facilities.floors.detailPanel.beds') },
            { value: 2, label: t('facilities.floors.detailPanel.roomTypes') },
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
            <span className="text-[13px] font-medium text-app-muted">
              {t('facilities.floors.detailPanel.occupancyRate')}
            </span>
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
            <h3 className="text-sm font-semibold text-app">
              {t('facilities.floors.detailPanel.basicInfo')}
            </h3>
            <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition ${isEditing ? 'bg-primary/10 text-primary' : 'text-app-muted hover:bg-surface-muted hover:text-app-muted'}`}
                title={t('facilities.floors.detailPanel.editInfo')}
              >
                <Pencil size={13} />
              </button>
            </PermissionGate>
          </div>
          <div className="flex flex-col divide-y divide-app-border rounded-xl border border-app-border">
            {[
              {
                label: t('facilities.floors.detailPanel.floorName'),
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
                label: t('facilities.floors.detailPanel.symbol'),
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
              { label: t('facilities.floors.detailPanel.building'), value: editData.buildingName },
              {
                label: t('facilities.floors.detailPanel.roomCount'),
                value: `${editData.rooms} ${t('facilities.floors.detailPanel.rooms').toLowerCase()}`,
                editable: false,
              },
              {
                label: t('facilities.floors.detailPanel.bedCount'),
                value: `${editData.beds} ${t('facilities.floors.detailPanel.beds').toLowerCase()}`,
              },
              {
                label: t('facilities.floors.detailPanel.basePrice'),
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
              { label: t('facilities.floors.detailPanel.template'), value: editData.template },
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
            <span className="text-sm font-semibold text-app">
              {t('facilities.floors.detailPanel.roomMap')}
            </span>
            <button
              type="button"
              className="flex items-center gap-1 text-[13px] font-medium text-app-muted transition hover:text-app"
            >
              {t('facilities.floors.detailPanel.viewDetails')} <ExternalLink size={11} />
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
            disabled={isSaving}
            onClick={() => {
              setEditData(floor)
              setIsEditing(false)
            }}
            className="flex-1 rounded-lg border border-app-border py-2 text-[13px] font-semibold text-app transition hover:bg-surface-muted disabled:opacity-50"
          >
            {t('facilities.floors.detailPanel.cancel')}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="flex-[1.5] flex items-center justify-center gap-2 rounded-lg bg-primary py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary disabled:opacity-50"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            {t('facilities.floors.detailPanel.save')}
          </button>
        </div>
      ) : null}
    </div>
  )
}

function AddFloorModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { t } = useTranslation()
  const [step, setStep] = useState(1)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const { buildings } = useBuildings({ size: 10 })

  // Step 1 states
  const [buildingId, setBuildingId] = useState('')
  const [name, setName] = useState('')
  const [symbol, setSymbol] = useState('')
  const [status, setStatus] = useState<FloorRecord['status']>('active')
  const [expectedRooms, setExpectedRooms] = useState(10)
  const [bedsPerRoom, setBedsPerRoom] = useState(6)
  const [bedType, setBedType] = useState('single')
  const [basePrice, setBasePrice] = useState(1500000)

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
    { num: 1, label: t('facilities.floors.addModal.step1') },
    { num: 2, label: t('facilities.floors.addModal.step2') },
    { num: 3, label: t('facilities.floors.addModal.step3') },
  ]

  const handleNext = async () => {
    setErrorMsg('')
    if (step === 1) {
      if (!buildingId || !name || !symbol) {
        return setErrorMsg(t('facilities.floors.addModal.requiredFields'))
      }
      if (rooms.length === 0 || rooms.length !== expectedRooms) {
        const newRooms = Array.from({ length: expectedRooms }).map((_, i) => ({
          id: String(Date.now() + i),
          code: `${buildings.find((b) => b.id === buildingId)?.name || ''}-${symbol}${(i + 1).toString().padStart(2, '0')}`,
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
      setIsSaving(true)
      try {
        const newFloor = await floorApi.create({
          name,
          symbol,
          buildingId,
          status,
          baseRoomPrice: basePrice,
        })

        if (rooms.length > 0) {
          await Promise.all(
            rooms.map((r) =>
              roomApi.create({
                code: r.code,
                buildingId,
                floorId: newFloor.id,
                capacity: r.beds,
                hasBunkBeds: r.hasBunkBeds,
                area: r.area,
                status: 'active',
              }),
            ),
          )
        }

        onSuccess()
      } catch (e: any) {
        setErrorMsg(e.message || t('common.error'))
        setIsSaving(false)
      }
    }
  }

  const addRoom = () => {
    setRooms([
      ...rooms,
      {
        id: String(Date.now()),
        code: `${symbol ? symbol + '-' : ''}${(rooms.length + 1).toString().padStart(2, '0')}`,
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
            <p className="mt-0.5 text-[18px] font-semibold text-app">
              {t('facilities.floors.addModal.title')}
            </p>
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
                      {t('facilities.floors.addModal.building')}{' '}
                      <span className="text-danger">*</span>
                    </label>
                    <Dropdown
                      value={buildingId}
                      onChange={setBuildingId}
                      options={[
                        { value: '', label: t('facilities.floors.addModal.buildingPlaceholder') },
                        ...buildings.map((b) => ({ value: b.id, label: b.name })),
                      ]}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      {t('facilities.floors.addModal.status')}{' '}
                      <span className="text-danger">*</span>
                    </label>
                    <StatusDropdown status={status} onChange={setStatus} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      {t('facilities.floors.addModal.floorName')}{' '}
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t('facilities.floors.addModal.namePlaceholder')}
                      className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      {t('facilities.floors.addModal.symbol')}{' '}
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      value={symbol}
                      onChange={(e) => setSymbol(e.target.value)}
                      placeholder={t('facilities.floors.addModal.symbolPlaceholder')}
                      className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      {t('facilities.floors.addModal.expectedRooms')}{' '}
                      <span className="text-danger">*</span>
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
                      {t('facilities.floors.addModal.basePrice')}{' '}
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="number"
                      value={basePrice}
                      onChange={(e) => setBasePrice(Number(e.target.value) || 0)}
                      className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      {t('facilities.floors.addModal.bedType')}{' '}
                      <span className="text-danger">*</span>
                    </label>
                    <Dropdown
                      value={bedType}
                      onChange={setBedType}
                      placement="top"
                      options={[
                        { value: 'single', label: t('facilities.floors.addModal.singleBed') },
                        { value: 'bunk', label: t('facilities.floors.addModal.bunkBed') },
                      ]}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-app-muted">
                      {t('facilities.floors.addModal.bedsPerRoom')}{' '}
                      <span className="text-danger">*</span>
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
                    {t('facilities.floors.addModal.customInfoDesc')}
                  </p>
                  <button
                    type="button"
                    onClick={addRoom}
                    className="flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-[13px] font-semibold text-primary shadow-sm border border-primary transition hover:bg-primary/10"
                  >
                    <PlusCircle size={14} /> {t('facilities.floors.addModal.addRoom')}
                  </button>
                </div>
                <div className="rounded-xl border border-app-border overflow-hidden">
                  <table className="w-full text-left text-[13px] whitespace-nowrap">
                    <thead className="bg-surface-muted border-b border-app-border">
                      <tr>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] w-16">
                          {t('facilities.floors.addModal.tableIndex')}
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px]">
                          {t('facilities.floors.addModal.tableRoomCode')}
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] w-48">
                          {t('facilities.floors.addModal.tableBedType')}
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] w-24">
                          {t('facilities.floors.addModal.tableBedCount')}
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] w-32">
                          {t('facilities.floors.addModal.tableArea')}
                        </th>
                        <th className="px-4 py-3 font-semibold text-app-muted text-[13px] text-right w-20">
                          {t('facilities.floors.addModal.tableActions')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-app-border">
                      {rooms.map((room, idx) => (
                        <tr key={room.id} className="hover:bg-surface-muted transition">
                          <td data-column="index" className="px-4 py-3 text-app-muted">
                            {idx + 1}
                          </td>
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
                              <option value="single">
                                {t('facilities.floors.addModal.singleBed')}
                              </option>
                              <option value="bunk">
                                {t('facilities.floors.addModal.bunkBed')}
                              </option>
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
                      {t('facilities.floors.addModal.noRooms')}
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="w-full flex flex-col gap-5">
                <div className="rounded-xl border border-app-border bg-surface-muted p-5 flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">
                      {t('facilities.floors.addModal.confirmBuilding')}
                    </span>
                    <span className="text-[13px] font-bold text-app">
                      {buildings.find((b) => b.id === buildingId)?.name || '---'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">
                      {t('facilities.floors.addModal.confirmFloorName')}
                    </span>
                    <span className="text-[13px] font-bold text-app">{name || '---'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">
                      {t('facilities.floors.addModal.confirmSymbol')}
                    </span>
                    <span className="text-[13px] font-bold text-app">{symbol || '---'}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">
                      {t('facilities.floors.addModal.confirmStatus')}
                    </span>
                    <span className="text-[13px] font-bold text-success">{status}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-app-border pb-3">
                    <span className="text-[13px] font-medium text-app-muted">
                      {t('facilities.floors.addModal.confirmTotalRooms')}
                    </span>
                    <span className="text-[13px] font-bold text-app">{rooms.length}</span>
                  </div>
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-[13px] font-medium text-app-muted">
                      {t('facilities.floors.detailPanel.bedCount')}
                    </span>
                    <span className="text-[13px] font-bold text-primary">
                      {rooms.reduce((acc, r) => acc + (r.beds || 0), 0)}
                    </span>
                  </div>
                </div>
                {errorMsg && (
                  <div className="rounded-xl border border-danger bg-danger/10 p-4">
                    <p className="text-[13px] leading-relaxed text-danger">{errorMsg}</p>
                  </div>
                )}
                <div className="rounded-xl border border-warning bg-warning/10 p-4">
                  <p className="text-[13px] leading-relaxed text-warning">
                    <span className="font-bold">{t('common.note')}:</span>{' '}
                    {t('facilities.floors.addModal.finalNote')}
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
            {t('facilities.floors.addModal.cancel')}
          </button>
          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="flex items-center gap-1 rounded-lg border border-app-border bg-surface px-4 py-2 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
              >
                <ChevronLeft size={14} /> {t('facilities.floors.addModal.back')}
              </button>
            )}
            <button
              type="button"
              disabled={isSaving}
              onClick={handleNext}
              className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary disabled:opacity-50"
            >
              {isSaving && <Loader2 size={14} className="animate-spin" />}
              {step === 3 ? (
                t('facilities.floors.addModal.finish')
              ) : (
                <>
                  {t('facilities.floors.addModal.next')} <ChevronRight size={14} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function FloorsPage() {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [activeTab, setActiveTab] = useState<
    'all' | 'active' | 'empty' | 'maintenance' | 'disabled'
  >('all')
  const [selectedFloor, setSelectedFloor] = useState<FloorRecord | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const queryStatus = activeTab === 'all' ? (statusFilter === 'all' ? '' : statusFilter) : activeTab

  const { floors, totalElements, isLoading, reload } = useFloors({
    page: currentPage - 1,
    size: pageSize,
    keyword: search,
    buildingId: buildingFilter === 'all' ? '' : buildingFilter,
    status: queryStatus,
  })
  const { buildings } = useBuildings({ size: 10 })

  // ── Stats ──
  const total = totalElements
  const active = floors.filter((f) => f.status === 'active').length
  const empty = floors.filter((f) => f.status === 'empty').length
  const maintenance = floors.filter((f) => f.status === 'maintenance').length

  const avgOcc =
    floors.length > 0
      ? (floors.reduce((s, f) => s + f.occupancyRate, 0) / floors.length).toFixed(1)
      : '0.0'

  const STAT_CARDS = [
    {
      value: total,
      label: t('facilities.floors.totalFloors'),
      sub: t('facilities.buildings.matchedFilter'),
      accent: 'text-app',
      bar: null,
    },
    {
      value: active,
      label: t('facilities.floors.active'),
      sub: floors.length
        ? `${((active / floors.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      accent: 'text-success',
      bar: floors.length ? (active / floors.length) * 100 : 0,
    },
    {
      value: empty,
      label: t('facilities.floors.empty'),
      sub: floors.length
        ? `${((empty / floors.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      accent: 'text-secondary',
      bar: floors.length ? (empty / floors.length) * 100 : 0,
    },
    {
      value: maintenance,
      label: t('facilities.floors.maintenance'),
      sub: floors.length
        ? `${((maintenance / floors.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      accent: 'text-warning',
      bar: floors.length ? (maintenance / floors.length) * 100 : 0,
    },
    {
      value: `${avgOcc}%`,
      label: t('facilities.floors.occupancyRate'),
      sub: t('facilities.floors.averageOnPage'),
      accent: 'text-app',
      bar: parseFloat(avgOcc),
    },
  ]

  return (
    <>
      {showAddModal && (
        <AddFloorModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false)
            reload()
          }}
        />
      )}

      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Page header ── */}
        <div className="flex shrink-0 items-center justify-between">
          <div>
            <h1 className="mt-0.5 text-[22px] font-semibold text-app">
              {t('facilities.floors.title')}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-on-primary shadow-sm transition hover:bg-primary"
              >
                <Plus size={14} />
                {t('facilities.floors.add')}
              </button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border border-app-border bg-surface px-4 py-2.5 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
              >
                <Download size={14} />
                {t('facilities.floors.export')}
              </button>
            </PermissionGate>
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
                    placeholder={t('facilities.floors.searchPlaceholder')}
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
                      { value: 'all', label: t('facilities.floors.allBuildings') },
                      ...buildings.map((b) => ({ value: b.id, label: b.name })),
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
                      { value: 'all', label: t('facilities.floors.allStatuses') },
                      { value: 'active', label: t('facilities.floors.active') },
                      { value: 'empty', label: t('facilities.floors.empty') },
                      { value: 'maintenance', label: t('facilities.floors.maintenance') },
                    ]}
                  />
                </div>
              </div>

              {/* Tabs */}
              <div className="flex shrink-0 border-b border-app-border px-2">
                {(
                  [
                    { id: 'all', label: t('facilities.floors.all') },
                    { id: 'active', label: t('facilities.floors.active') },
                    { id: 'empty', label: t('facilities.floors.empty') },
                    { id: 'maintenance', label: t('facilities.floors.maintenance') },
                    { id: 'disabled', label: t('facilities.floors.disabled') },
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
                        t('facilities.floors.table.index'),
                        t('facilities.floors.table.floor'),
                        t('facilities.floors.detailPanel.symbol'),
                        t('facilities.floors.table.building'),
                        t('facilities.floors.table.rooms'),
                        t('facilities.floors.table.beds'),
                        t('facilities.floors.detailPanel.basePrice'),
                        t('facilities.floors.table.status'),
                        t('facilities.floors.detailPanel.template'),
                      ].map((col) => (
                        <th
                          key={col}
                          className="px-4 py-2.5 text-left text-[13px] font-bold tracking-wide text-app-muted"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={9} className="p-0">
                          <LoadingOverlay title={t('facilities.floors.loading')} />
                        </td>
                      </tr>
                    ) : floors.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-[13px] text-app-muted">
                          {t('facilities.floors.noResults')}
                        </td>
                      </tr>
                    ) : (
                      floors.map((floor, idx) => (
                        <tr
                          key={floor.id}
                          onClick={() => setSelectedFloor(floor)}
                          data-selected={selectedFloor?.id === floor.id || undefined}
                          className="cursor-pointer border-b border-app-border transition-colors last:border-0"
                        >
                          <td data-column="index" className="px-4 py-3 text-[13px] text-app-muted">
                            {(currentPage - 1) * pageSize + idx + 1}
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
                            {new Intl.NumberFormat('vi-VN').format(floor.baseRoomPrice || 0)} đ
                          </td>
                          <td data-column="status" className="px-4 py-3">
                            <StatusBadge status={floor.status} />
                          </td>
                          <td className="px-4 py-3 text-[13px] text-app-muted">{floor.template}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="shrink-0 border-t border-app-border px-4 py-3">
                <Pagination
                  currentPage={currentPage}
                  totalItems={totalElements}
                  pageSize={pageSize}
                  onPageSizeChange={setPageSize}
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
              onUpdated={() => reload()}
              onDeleted={() => {
                setSelectedFloor(null)
                reload()
              }}
            />
          )}
        </div>
      </div>
    </>
  )
}
