import { TabButton } from '../../../common/components/Tabs'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
/*eslint-disable */
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  ExternalLink,
  Gauge,
  Layers,
  Loader2,
  Pencil,
  Plus,
  PlusCircle,
  Trash2,
  Wrench,
  X,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  ConfirmDialog,
  Dropdown,
  PageSkeleton,
  MoneyInput,
  PermissionGate,
  PriceSourceBadge,
  SearchSelect,
  SearchToolbar,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  StatCard,
  StatCardGrid,
} from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import { PERMISSIONS } from '../../../common/constants/permissions'
import type { DataTableSort, FloorRecord } from '../../../common/types'
import { useFloors } from '../hooks/useFloors'
import { floorApi } from '../api/floor.api'
import { roomApi } from '../../rooms/api/room.api'
import { useBuildings } from '../../buildings/hooks/useBuildings'
import { FloorTable } from '../components/FloorTable'
import { FloorRoomDraftTable, type DraftRoom } from '../components/FloorRoomDraftTable'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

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
  const { notify } = useAppStore()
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
        buildingId: editData.buildingId,
        status: currentStatus,
        template: editData.template,
        baseRoomPrice: editData.baseRoomPrice,
      })
      onUpdated()
      setIsEditing(false)
    } catch (e: any) {
      notify(e.message || 'Lỗi khi cập nhật tầng', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleStatusChange = async (newStatus: FloorRecord['status']) => {
    try {
      await floorApi.update(floor.id, {
        name: editData.name,
        symbol: editData.symbol,
        buildingId: editData.buildingId,
        status: newStatus,
        template: editData.template,
        baseRoomPrice: editData.baseRoomPrice,
      })
      setCurrentStatus(newStatus)
      onUpdated()
    } catch (e: any) {
      notify(e.message || 'Lỗi khi cập nhật trạng thái', 'error')
    }
  }

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const handleDelete = () => setConfirmDeleteOpen(true)
  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await floorApi.remove(floor.id)
      onDeleted()
    } catch (e: any) {
      notify(e.message || 'Lỗi khi xóa tầng', 'error')
    } finally {
      setDeleting(false)
      setConfirmDeleteOpen(false)
    }
  }

  return (
    <div className="flex max-h-[90vh] w-full max-w-2xl min-h-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
      <ConfirmDialog
        open={confirmDeleteOpen}
        tone="danger"
        title={t('common.confirmDeleteTitle')}
        message={t('facilities.floors.detailPanel.deleteConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
        loading={deleting}
      />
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
            aria-label={t('common.close')}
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
                value: (
                  <div className="flex flex-col items-end gap-0.5">
                    <span>
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(editData.baseRoomPrice)}
                    </span>
                    <PriceSourceBadge
                      source={editData.priceSource}
                      updatedAt={editData.priceUpdatedAt}
                    />
                  </div>
                ),
                editable: true,
                renderEdit: () => (
                  <div className="w-full">
                    <MoneyInput
                      value={editData.baseRoomPrice}
                      onChange={(value) => setEditData({ ...editData, baseRoomPrice: value ?? 0 })}
                      className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                    />
                    <p className="mt-1 text-left text-[12px] font-normal text-app-muted">
                      {t('facilities.priceSource.floorHint')}
                    </p>
                  </div>
                ),
              },
              {
                // Chỉ hiển thị — phân khu được chỉnh ở Quản lý tòa nhà (chi tiết tòa → Phân khu theo tầng).
                label: t('facilities.floors.detailPanel.gender'),
                value: (
                  <span title={t('facilities.floors.genderManagedByBuilding')}>
                    {t(`facilities.floors.gender.${editData.gender ?? 'none'}`)}
                  </span>
                ),
                editable: false,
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
  const { notify } = useAppStore()
  const [step, setStep] = useState(1)
  const [isSaving, setIsSaving] = useState(false)

  const { buildings } = useBuildings({ size: 100, status: 'active' })

  // Step 1 states
  const [buildingId, setBuildingId] = useState('')
  const [name, setName] = useState('')
  const [symbol, setSymbol] = useState('')
  const [status, setStatus] = useState<FloorRecord['status']>('active')
  const [expectedRooms, setExpectedRooms] = useState(10)
  const [bedsPerRoom, setBedsPerRoom] = useState(6)
  const [bedType, setBedType] = useState('single')
  // null = chưa nhập: tầng mới theo giá tòa (BE ghi nguồn giá "Theo tòa"); nhập khác giá tòa = giá riêng của tầng.
  const [customBasePrice, setBasePrice] = useState<number | null>(null)
  // Tầng mới thừa kế giới tính của tòa (BE tự áp); chỉnh phân khu ở Quản lý tòa nhà.
  const selectedBuilding = buildings.find((b) => b.id === buildingId)
  const basePrice = customBasePrice ?? selectedBuilding?.baseRoomPrice ?? null

  // Step 2 states
  const [rooms, setRooms] = useState<DraftRoom[]>([])

  const steps = [
    { num: 1, label: t('facilities.floors.addModal.step1') },
    { num: 2, label: t('facilities.floors.addModal.step2') },
    { num: 3, label: t('facilities.floors.addModal.step3') },
  ]

  const handleNext = async () => {
    if (step === 1) {
      if (!buildingId || !name || !symbol) {
        return notify(t('facilities.floors.addModal.requiredFields'), 'error')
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
        notify(e.message || t('common.error'), 'error')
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

                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-semibold text-app-muted">
                    {t('facilities.floors.detailPanel.gender')}
                  </label>
                  <div className="rounded-xl border border-app-border bg-surface-muted px-3 py-2.5 text-[13px] text-app">
                    {t('facilities.floors.genderFromBuilding', {
                      gender: t(`facilities.floors.gender.${selectedBuilding?.gender ?? 'none'}`),
                    })}
                  </div>
                  <p className="text-[12px] text-app-muted">
                    {t('facilities.floors.genderManagedByBuilding')}
                  </p>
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
                    <MoneyInput
                      value={basePrice}
                      onChange={(value) => setBasePrice(value ?? 0)}
                      className="w-full rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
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
                <div className="border-app-border overflow-hidden rounded-xl border">
                  <FloorRoomDraftTable rooms={rooms} onUpdate={updateRoom} onRemove={removeRoom} />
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
  const [statusFilter, setStatusFilter] = useState('active')
  const [genderFilter, setGenderFilter] = useState('all')
  const [activeTab, setActiveTab] = useState<
    'all' | 'active' | 'empty' | 'maintenance' | 'disabled'
  >('all')
  const [selectedFloor, setSelectedFloor] = useState<FloorRecord | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)

  const queryStatus = activeTab === 'all' ? (statusFilter === 'all' ? '' : statusFilter) : activeTab

  const { floors, totalElements, isLoading, reload } = useFloors({
    page: currentPage - 1,
    size: pageSize,
    keyword: search,
    buildingId: buildingFilter === 'all' ? '' : buildingFilter,
    status: queryStatus,
    gender: genderFilter === 'all' ? '' : genderFilter,
    sortBy: sort?.key,
    sortDirection: sort?.order,
  })
  const { buildings } = useBuildings({ size: 100, status: 'active' })

  useReportExportSource('facility-floors', (page) =>
    floorApi.getAll({
      keyword: search,
      buildingId: buildingFilter === 'all' ? '' : buildingFilter,
      status: queryStatus,
      gender: genderFilter === 'all' ? '' : genderFilter,
      sortBy: sort?.key,
      sortDirection: sort?.order,
      page,
      size: 100,
    }),
  )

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
      icon: Layers,
      tone: 'blue' as const,
    },
    {
      value: active,
      label: t('facilities.floors.active'),
      sub: floors.length
        ? `${((active / floors.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      icon: CheckCircle2,
      tone: 'green' as const,
    },
    {
      value: empty,
      label: t('facilities.floors.empty'),
      sub: floors.length
        ? `${((empty / floors.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      icon: DoorOpen,
      tone: 'orange' as const,
    },
    {
      value: maintenance,
      label: t('facilities.floors.maintenance'),
      sub: floors.length
        ? `${((maintenance / floors.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      icon: Wrench,
      tone: 'red' as const,
    },
    {
      value: `${avgOcc}%`,
      label: t('facilities.floors.occupancyRate'),
      sub: t('facilities.floors.averageOnPage'),
      icon: Gauge,
      tone: 'violet' as const,
    },
  ]

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(isLoading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full flex-col gap-3 overflow-hidden">
        <SkeletonPageHeader title={t('facilities.floors.title')} actions={['w-32', 'w-28']} />
        <SkeletonStatCards count={5} size="sm" />
        <SkeletonTablePanel toolbar tabs={5} columns={7} className="flex-1" />
      </PageSkeleton>
    )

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
        <div className="flex shrink-0 items-center justify-between !pb-0">
          <div>
            <h1 className="mt-0.5 text-[22px] font-semibold text-app">
              {t('facilities.floors.title')}
            </h1>
          </div>
          <div className="app-page-actions flex flex-wrap items-center justify-end gap-2">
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
              <ExportButton
                tableId="facility-floors"
                disabled={isLoading}
                type="button"

                className="flex items-center gap-2 rounded-xl border border-app-border bg-surface px-4 py-2.5 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
              />
            </PermissionGate>
          </div>
        </div>

        {/* ── Main content ── */}
        <div className="flex min-h-0 flex-1 gap-2 overflow-hidden">
          {/* Left column */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            {/* Stat cards — no icon, clean number focus */}
            <StatCardGrid count={STAT_CARDS.length}>
              {STAT_CARDS.map((card) => (
                <StatCard
                  key={card.label}
                  size="sm"
                  tone={card.tone}
                  icon={card.icon}
                  label={card.label}
                  value={card.value}
                  note={{ text: card.sub }}
                />
              ))}
            </StatCardGrid>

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
              <SearchToolbar<{ building: string; status: string; gender: string }>
                className="shrink-0 border-b border-app-border px-4 py-3"
                keyword={search}
                onSearch={(value) => {
                  setSearch(value)
                  setCurrentPage(1)
                }}
                placeholder={t('facilities.floors.searchPlaceholder')}
                filters={{ building: buildingFilter, status: statusFilter, gender: genderFilter }}
                defaultFilters={{ building: 'all', status: 'active', gender: 'all' }}
                onApply={(next) => {
                  setBuildingFilter(next.building)
                  setStatusFilter(next.status)
                  setGenderFilter(next.gender)
                  setCurrentPage(1)
                }}
                activeChips={[
                  ...(buildingFilter !== 'all'
                    ? [
                        {
                          key: 'building' as const,
                          label:
                            buildings.find((b) => b.id === buildingFilter)?.name ?? buildingFilter,
                        },
                      ]
                    : []),
                  ...(statusFilter !== 'all'
                    ? [{ key: 'status' as const, label: t(`facilities.floors.${statusFilter}`) }]
                    : []),
                  ...(genderFilter !== 'all'
                    ? [
                        {
                          key: 'gender' as const,
                          label: t(`facilities.floors.gender.${genderFilter}`),
                        },
                      ]
                    : []),
                ]}
                renderFields={(draft, setField) => (
                  <>
                    <SearchSelect
                      label={t('searchToolbar.fields.building')}
                      value={draft.building}
                      onChange={(value) => setField('building', value)}
                      options={[
                        { value: 'all', label: t('facilities.floors.allBuildings') },
                        ...buildings.map((b) => ({ value: b.id, label: b.name })),
                      ]}
                    />
                    <SearchSelect
                      label={t('searchToolbar.fields.status')}
                      value={draft.status}
                      onChange={(value) => setField('status', value)}
                      options={[
                        { value: 'all', label: t('facilities.floors.allStatuses') },
                        { value: 'active', label: t('facilities.floors.active') },
                        { value: 'empty', label: t('facilities.floors.empty') },
                        { value: 'maintenance', label: t('facilities.floors.maintenance') },
                      ]}
                    />
                    <SearchSelect
                      label={t('facilities.floors.detailPanel.gender')}
                      value={draft.gender}
                      onChange={(value) => setField('gender', value)}
                      options={[
                        { value: 'all', label: t('facilities.floors.all') },
                        { value: 'male', label: t('facilities.floors.gender.male') },
                        { value: 'female', label: t('facilities.floors.gender.female') },
                        { value: 'none', label: t('facilities.floors.gender.none') },
                      ]}
                    />
                  </>
                )}
              />

              {/* Tabs */}
              <div role="tablist" className="flex shrink-0 border-b border-app-border px-2">
                {(
                  [
                    { id: 'all', label: t('facilities.floors.all') },
                    { id: 'active', label: t('facilities.floors.active') },
                    { id: 'empty', label: t('facilities.floors.empty') },
                    { id: 'maintenance', label: t('facilities.floors.maintenance') },
                    { id: 'disabled', label: t('facilities.floors.disabled') },
                  ] as const
                ).map((tab) => (
                  <TabButton
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id)
                      setCurrentPage(1)
                    }}
                    active={activeTab === tab.id}
                  >
                    {tab.label}
                  </TabButton>
                ))}
              </div>

              <FloorTable
                floors={floors}
                totalItems={totalElements}
                currentPage={currentPage}
                pageSize={pageSize}
                isLoading={isLoading}
                onSelect={setSelectedFloor}
                onPageChange={setCurrentPage}
                onPageSizeChange={setPageSize}
                sort={sort}
                onSortChange={(nextSort) => {
                  setSort(nextSort)
                  setCurrentPage(1)
                }}
              />
            </div>
          </div>
        </div>
      </div>
      {selectedFloor && (
        <DetailDialog
          title={t('facilities.floors.detailPanel.title')}
          onClose={() => setSelectedFloor(null)}
        >
          <FloorDetailPanel
            key={selectedFloor.id}
            floor={selectedFloor}
            onClose={() => setSelectedFloor(null)}
            onUpdated={reload}
            onDeleted={() => {
              setSelectedFloor(null)
              reload()
            }}
          />
        </DetailDialog>
      )}
    </>
  )
}
