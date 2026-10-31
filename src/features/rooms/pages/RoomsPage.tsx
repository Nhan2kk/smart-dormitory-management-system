import { TabButton } from '../../../common/components/Tabs'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import {
  BedSingle,
  Briefcase,
  CheckCircle2,
  DoorOpen,
  Gauge,
  Laptop,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import type { BedRecord, RoomRecord, RoomStatus } from '../../../common/types/room.type'
import type { DataTableSort } from '../../../common/types'
import {
  ConfirmDialog,
  Dropdown,
  PageSkeleton,
  PermissionGate,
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
import { useRooms } from '../hooks/useRooms'
import { roomApi } from '../api/room.api'
import { useBuildings } from '../../buildings/hooks/useBuildings'
import { useFloors } from '../../floors/hooks/useFloors'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { RoomResidentsDialog } from '../components/RoomResidentsDialog'
import { RoomTable } from '../components/RoomTable'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { useRoomTypes } from '../../room-types/hooks/useRoomTypes'
import { FacilityImportDialog } from '../../../common/components/FacilityImportDialog'
import { ManagementDialog } from '../../../common/components/ManagementDialog'
import { useAuthStore } from '../../../app/store/auth.store'
import { hasPermission } from '../../../common/utils/permission'
import type { RoomDeletability } from '../api/room.api'

const STATUS_MAP = (
  t: any,
): Record<RoomRecord['status'], { label: string; cls: string; dotCls: string }> => ({
  active: {
    label: t('facilities.rooms.active'),
    cls: 'bg-primary/10 text-primary ring-1 ring-primary/30',
    dotCls: 'bg-primary/100',
  },
  empty: {
    label: t('facilities.rooms.emptyBeds'),
    cls: 'bg-success/10 text-success ring-1 ring-success/30',
    dotCls: 'bg-success/100',
  },
  maintenance: {
    label: t('facilities.rooms.maintenance'),
    cls: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
    dotCls: 'bg-surface-muted0',
  },
})

function StatusDropdown({
  status,
  onChange,
}: {
  status: RoomRecord['status']
  onChange: (s: RoomRecord['status']) => void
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
            {(Object.keys(STATUS_MAP(t)) as Array<RoomRecord['status']>).map((key) => {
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

function RoomDetailPanel({
  room,
  onClose,
  onUpdated,
  onDeleted,
}: {
  room: RoomRecord
  onClose: () => void
  onUpdated: () => void
  onDeleted: () => void
}) {
  const { notify } = useAppStore()
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'info' | 'history'>('info')
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<RoomRecord>(room)
  const [isSaving, setIsSaving] = useState(false)

  const { types } = useRoomTypes()
  const { user } = useAuthStore()
  const canManage = hasPermission(user, PERMISSIONS.FACILITY_MANAGE)
  const [eligibility, setEligibility] = useState<RoomDeletability | null>(null)
  useEffect(() => {
    if (!canManage) return
    let active = true
    roomApi
      .deletability(room.id)
      .then((value) => {
        if (active) setEligibility(value)
      })
      .catch((error) => {
        if (active) notify(error.message || t('roomDeletion.checkFailed'), 'error')
      })
    return () => {
      active = false
    }
  }, [room.id, canManage, notify, t])

  useEffect(() => {
    setEditData(room)
  }, [room])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await roomApi.update(room.id, {
        code: editData.code,
        buildingId: editData.buildingId,
        floorId: editData.floorId,
        type: editData.type,
        area: editData.area,
        price: editData.price,
        roomTypeId: editData.roomTypeId,
        hasBunkBeds: Boolean(editData.hasBunkBeds),
        capacity: editData.capacity,
        status: editData.status,
        notes: editData.notes,
      })
      onUpdated()
      setIsEditing(false)
    } catch (e: any) {
      notify(e.message || 'Lỗi khi cập nhật phòng', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const handleDelete = () => setConfirmDeleteOpen(true)
  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await roomApi.remove(room.id)
      onDeleted()
    } catch (e: any) {
      notify(e.message || 'Lỗi xóa phòng: ' + e.message, 'error')
    } finally {
      setDeleting(false)
      setConfirmDeleteOpen(false)
    }
  }

  const occupancyPct =
    editData.status === 'maintenance'
      ? 0
      : Math.round((editData.occupants / editData.capacity) * 100)

  const isBunk = editData.hasBunkBeds === true
  const bedChunks = isBunk
    ? editData.beds.reduce(
        (result: any[], item: any, index: number) => {
          const chunkIndex = Math.floor(index / 2)
          if (!result[chunkIndex]) result[chunkIndex] = []
          result[chunkIndex].push(item)
          return result
        },
        [] as (typeof editData.beds)[],
      )
    : editData.beds.map((b: any) => [b])

  return (
    <div className="flex max-h-[90vh] w-full max-w-2xl min-h-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
      <ConfirmDialog
        open={confirmDeleteOpen}
        tone="danger"
        title={t('common.confirmDeleteTitle')}
        message={t('roomDeletion.confirm')}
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
            {t('facilities.rooms.detailPanel.title')} {room.code}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
            <button
              type="button"
              onClick={handleDelete}
              disabled={!eligibility?.deletable || deleting}
              className="flex h-8 w-8 items-center justify-center rounded-full text-danger transition hover:bg-danger/10"
              title={
                eligibility?.deletable
                  ? t('facilities.rooms.detailPanel.deleteRoom')
                  : eligibility?.usages
                      .map(
                        (usage) =>
                          `${t(`roomDeletion.usage.${usage.code}`, { defaultValue: usage.label })}: ${usage.count}`,
                      )
                      .join('; ') || t('roomDeletion.checking')
              }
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

      {/* Tabs */}
      <div role="tablist" className="flex border-b border-app-border px-2">
        <TabButton type="button" onClick={() => setActiveTab('info')} active={activeTab === 'info'}>
          {t('facilities.rooms.detailPanel.basicInfo')}
        </TabButton>
        <TabButton
          type="button"
          onClick={() => setActiveTab('history')}
          active={activeTab === 'history'}
        >
          Lịch sử thay đổi
        </TabButton>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        {eligibility && !eligibility.deletable && (
          <div className="rounded-lg bg-warning/10 p-3 text-sm">
            <p className="font-semibold">{t('roomDeletion.blocked')}</p>
            <ul>
              {eligibility.usages.map((usage) => (
                <li key={usage.code}>
                  {t(`roomDeletion.usage.${usage.code}`, { defaultValue: usage.label })}:{' '}
                  {usage.count}
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="mt-2 font-semibold text-primary"
              disabled={isSaving}
              onClick={async () => {
                setIsSaving(true)
                try {
                  const saved = await roomApi.update(room.id, {
                    code: editData.code,
                    buildingId: editData.buildingId,
                    floorId: editData.floorId,
                    type: editData.type,
                    area: editData.area,
                    capacity: editData.capacity,
                    roomTypeId: editData.roomTypeId,
                    hasBunkBeds: !!editData.hasBunkBeds,
                    notes: editData.notes,
                    status: 'maintenance',
                  })
                  setEditData(saved)
                  onUpdated()
                } catch (error: any) {
                  notify(error.message, 'error')
                } finally {
                  setIsSaving(false)
                }
              }}
            >
              {t('roomDeletion.deactivate')}
            </button>
          </div>
        )}
        {activeTab === 'info' ? (
          <>
            {/* Basic Info */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-app">
                  {t('facilities.rooms.detailPanel.basicInfo')}
                </h3>
                <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
                  <button
                    type="button"
                    onClick={() => setIsEditing(!isEditing)}
                    className={`flex h-7 w-7 items-center justify-center rounded-md transition ${isEditing ? 'bg-primary/10 text-primary' : 'text-app-muted hover:bg-surface-muted hover:text-app-muted'}`}
                    title={t('facilities.rooms.detailPanel.editInfo')}
                  >
                    <Pencil size={13} />
                  </button>
                </PermissionGate>
              </div>
              <div className="flex flex-col gap-3">
                {[
                  {
                    label: t('facilities.rooms.detailPanel.building'),
                    value: editData.buildingName,
                  },
                  { label: t('facilities.rooms.detailPanel.floor'), value: editData.floorName },
                  {
                    label: t('roomTypes.name'),
                    value: editData.roomTypeName || editData.type,
                    editable: true,
                    renderEdit: () => (
                      <select
                        value={editData.roomTypeId || ''}
                        onChange={(event) => {
                          const type = types.find((item) => item.id === event.target.value)
                          if (type)
                            setEditData({
                              ...editData,
                              roomTypeId: type.id,
                              roomTypeName: type.name,
                              type: type.name,
                              capacity: type.capacity,
                              hasBunkBeds: type.hasBunkBeds,
                              price: type.monthlyPrice,
                            })
                        }}
                        className="w-full rounded-md border border-app-border bg-surface px-2 py-1 text-sm"
                      >
                        <option value="">{t('roomTypes.select')}</option>
                        {types
                          .filter(
                            (type) => type.status === 'ACTIVE' || type.id === editData.roomTypeId,
                          )
                          .map((type) => (
                            <option key={type.id} value={type.id}>
                              {type.code} · {type.name}
                            </option>
                          ))}
                      </select>
                    ),
                  },
                  {
                    label: t('facilities.rooms.detailPanel.areaSize'),
                    value: `${editData.area} m²`,
                  },
                  {
                    label: t('facilities.rooms.detailPanel.basePrice'),
                    value: new Intl.NumberFormat('vi-VN', {
                      style: 'currency',
                      currency: 'VND',
                    }).format(editData.price),
                  },
                  {
                    label: t('facilities.rooms.detailPanel.bedType'),
                    value: editData.hasBunkBeds
                      ? t('facilities.rooms.bunkBed')
                      : t('facilities.rooms.singleBed'),
                    editable: false,
                    renderEdit: () => (
                      <select
                        value={editData.hasBunkBeds ? 'bunk' : 'single'}
                        onChange={(e) =>
                          setEditData({ ...editData, hasBunkBeds: e.target.value === 'bunk' })
                        }
                        className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                      >
                        <option value="single">{t('facilities.rooms.singleBed')}</option>
                        <option value="bunk">{t('facilities.rooms.bunkBed')}</option>
                      </select>
                    ),
                  },
                  {
                    label: t('facilities.rooms.detailPanel.bedCount'),
                    value: `${editData.capacity} ${t('facilities.rooms.detailPanel.beds').toLowerCase()}`,
                    editable: false,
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
                  <div className="w-28 text-[13px] text-app-muted">
                    {t('facilities.rooms.detailPanel.status')}
                  </div>
                  <div className="flex-1">
                    {isEditing ? (
                      <select
                        value={editData.status}
                        onChange={(e) =>
                          setEditData({ ...editData, status: e.target.value as RoomStatus })
                        }
                        className="w-full rounded-md border border-app-border px-2 py-1 text-[13px] focus:border-primary focus:outline-none"
                      >
                        <option value="active">{t('facilities.rooms.active')}</option>
                        <option value="empty">{t('facilities.rooms.emptyBeds')}</option>
                        <option value="maintenance">{t('facilities.rooms.maintenance')}</option>
                      </select>
                    ) : (
                      <PermissionGate
                        permission={PERMISSIONS.FACILITY_MANAGE}
                        fallback={
                          <span className={`status-badge ${STATUS_MAP(t)[editData.status].cls}`}>
                            {STATUS_MAP(t)[editData.status].label}
                          </span>
                        }
                      >
                        <StatusDropdown
                          status={editData.status}
                          onChange={async (newStatus) => {
                            try {
                              await roomApi.update(room.id, {
                                code: editData.code,
                                buildingId: editData.buildingId,
                                floorId: editData.floorId,
                                type: editData.type,
                                area: editData.area,
                                capacity: editData.capacity,
                                hasBunkBeds: Boolean(editData.hasBunkBeds),
                                status: newStatus,
                                price: editData.price,
                                roomTypeId: editData.roomTypeId,
                                notes: editData.notes,
                              })
                              setEditData({ ...editData, status: newStatus })
                              onUpdated()
                            } catch (e: any) {
                              notify(e.message || 'Lỗi cập nhật trạng thái', 'error')
                            }
                          }}
                        />
                      </PermissionGate>
                    )}
                  </div>
                </div>
                <div className="flex items-center">
                  <div className="w-8 text-app-muted">
                    <div className="h-1.5 w-1.5 rounded-full bg-surface-muted" />
                  </div>
                  <div className="w-28 text-[13px] text-app-muted">
                    {t('facilities.rooms.detailPanel.occupancyRate')}
                  </div>
                  <div className="flex-1 text-[13px] font-medium text-app">{occupancyPct}%</div>
                </div>
              </div>
            </div>

            <hr className="border-app-border" />

            {/* Beds Layout */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-app">
                  {t('facilities.rooms.detailPanel.bedMap')}
                </h3>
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
                    {bedChunks.map((chunk: any) => {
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
      {isEditing && (
        <div className="border-t border-app-border bg-surface p-4 flex gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              setEditData(room)
              setIsEditing(false)
            }}
            className="flex-1 rounded-lg border border-app-border py-2.5 text-[13px] font-medium text-app transition hover:bg-surface-muted disabled:opacity-50"
          >
            {t('facilities.rooms.detailPanel.cancel')}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="flex-[1.5] flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-[13px] font-medium text-on-primary transition hover:bg-primary disabled:opacity-50"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            {t('facilities.rooms.detailPanel.save')}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Add room modal ────────────────────────────────────────────────────────
function AddRoomModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { t } = useTranslation()
  const [code, setCode] = useState('')
  const [buildingId, setBuildingId] = useState('')
  const [floorId, setFloorId] = useState('')
  const [capacity, setCapacity] = useState(6)
  const [hasBunkBeds, setHasBunkBeds] = useState(true)
  const [roomTypeId, setRoomTypeId] = useState('')
  const { types } = useRoomTypes('', 'ACTIVE')
  const [area, setArea] = useState(25)

  const [isSaving, setIsSaving] = useState(false)
  const { notify } = useAppStore()

  const { buildings } = useBuildings({ size: 100, status: 'active' })
  const { floors } = useFloors({ size: 100, buildingId, status: 'active' }) // Fetch floors for selected building

  const handleSave = async () => {
    if (!code || !buildingId || !floorId || !roomTypeId) {
      return notify(t('facilities.rooms.addModal.requiredFields'), 'error')
    }
    setIsSaving(true)
    try {
      await roomApi.create({
        roomTypeId,
        code,
        buildingId,
        floorId,
        capacity,
        hasBunkBeds,
        area,
        status: 'active',
      })
      onSuccess()
    } catch (e: any) {
      notify(e.message || t('common.error'), 'error')
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-2xl flex flex-col">
        <div className="flex shrink-0 items-center justify-between border-b border-app-border px-5 py-5">
          <p className="mt-0.5 text-[18px] font-semibold text-app">
            {t('facilities.rooms.addModal.title')}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-semibold text-app-muted">
              {t('facilities.rooms.detailPanel.building')} <span className="text-danger">*</span>
            </label>
            <Dropdown
              value={buildingId}
              onChange={(val) => {
                setBuildingId(val)
                setFloorId('')
              }}
              options={[
                { value: '', label: t('facilities.floors.addModal.buildingPlaceholder') },
                ...buildings.map((b) => ({ value: b.id, label: b.name })),
              ]}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-semibold text-app-muted">
              {t('facilities.rooms.detailPanel.floor')} <span className="text-danger">*</span>
            </label>
            <Dropdown
              value={floorId}
              onChange={setFloorId}
              options={[
                { value: '', label: t('facilities.floors.addModal.floorPlaceholder') },
                ...floors.map((f) => ({ value: f.id, label: f.name })),
              ]}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-semibold text-app-muted">
              {t('facilities.rooms.addModal.roomCode')} <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] placeholder:text-app-muted focus:outline-none focus:ring-2 focus:ring-app-border"
              placeholder={t('facilities.rooms.addModal.codePlaceholder')}
            />
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            {t('roomTypes.name')} *
            <select
              className="rounded-xl border border-app-border bg-surface px-3 py-2.5"
              value={roomTypeId}
              onChange={(event) => {
                setRoomTypeId(event.target.value)
                const type = types.find((item) => item.id === event.target.value)
                if (type) {
                  setCapacity(type.capacity)
                  setHasBunkBeds(type.hasBunkBeds)
                }
              }}
            >
              <option value="">{t('roomTypes.select')}</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.code} · {type.name} ·{' '}
                  {new Intl.NumberFormat('vi-VN').format(type.monthlyPrice)} đ
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-app-muted">
                {t('facilities.rooms.detailPanel.bedCount')} <span className="text-danger">*</span>
              </label>
              <input
                type="number"
                value={capacity}
                readOnly
                onChange={(e) => setCapacity(parseInt(e.target.value) || 1)}
                className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-app-border"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-app-muted">
                {t('facilities.rooms.detailPanel.areaSize')}
              </label>
              <input
                type="number"
                value={area}
                onChange={(e) => setArea(parseInt(e.target.value) || 0)}
                className="rounded-xl border border-app-border px-3 py-2.5 text-[13px] focus:outline-none focus:ring-2 focus:ring-app-border"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 mt-1">
            <input
              type="checkbox"
              id="hasBunkBeds"
              checked={hasBunkBeds}
              disabled
              onChange={(e) => setHasBunkBeds(e.target.checked)}
              className="h-4 w-4 rounded border-app-border text-primary focus:ring-primary"
            />
            <label htmlFor="hasBunkBeds" className="text-[13px] font-medium text-app">
              {t('facilities.rooms.addModal.useBunkBeds')}
            </label>
          </div>
        </div>

        <div className="shrink-0 flex items-center justify-end gap-2 border-t border-app-border bg-surface-muted px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
          >
            {t('facilities.rooms.addModal.cancel')}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary disabled:opacity-50"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            {t('facilities.rooms.addModal.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function RoomsPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const [importing, setImporting] = useState(false)
  const [batchIds, setBatchIds] = useState<string[]>([])
  const [batchBusy, setBatchBusy] = useState(false)
  const [batchBlocked, setBatchBlocked] = useState<RoomDeletability[]>([])
  const [roomTypeFilter, setRoomTypeFilter] = useState('')
  const { types: filterTypes } = useRoomTypes()
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [floorFilter, setFloorFilter] = useState('all')
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'empty' | 'maintenance'>('active')
  const [selectedRoom, setSelectedRoom] = useState<RoomRecord | null>(null)
  const [residentsRoom, setResidentsRoom] = useState<RoomRecord | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)

  const queryStatus = activeTab === 'all' ? '' : activeTab

  const { rooms, totalElements, isLoading, reload } = useRooms({
    roomTypeId: roomTypeFilter,
    page: currentPage - 1,
    size: pageSize,
    keyword: search,
    buildingId: buildingFilter === 'all' ? '' : buildingFilter,
    floorId: floorFilter === 'all' ? '' : floorFilter,
    status: queryStatus as RoomStatus | '',
    sortBy: sort?.key,
    sortDirection: sort?.order,
  })

  useReportExportSource('facility-rooms', (page) =>
    roomApi.getAll({
      roomTypeId: roomTypeFilter,
      keyword: search,
      buildingId: buildingFilter === 'all' ? '' : buildingFilter,
      floorId: floorFilter === 'all' ? '' : floorFilter,
      status: queryStatus as RoomStatus | '',
      sortBy: sort?.key,
      sortDirection: sort?.order,
      page,
      size: 100,
    }),
  )

  const { buildings } = useBuildings({ size: 100, status: 'active' })
  const { floors: allFloors } = useFloors({
    size: 100,
    buildingId: buildingFilter === 'all' ? '' : buildingFilter,
    status: 'active',
  })

  // ── Stats ──
  const total = totalElements
  const active = rooms.filter((r) => r.status === 'active').length
  const empty = rooms.filter((r) => r.status === 'empty').length

  const avgOcc =
    rooms.length > 0
      ? (rooms.reduce((s, r) => s + (r.occupants / r.capacity) * 100, 0) / rooms.length).toFixed(1)
      : '0.0'

  const STAT_CARDS = [
    {
      value: total,
      label: t('facilities.rooms.totalRooms'),
      sub: t('facilities.buildings.matchedFilter'),
      icon: DoorOpen,
      tone: 'blue' as const,
    },
    {
      value: active,
      label: t('facilities.rooms.active'),
      sub: rooms.length
        ? `${((active / rooms.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      icon: CheckCircle2,
      tone: 'green' as const,
    },
    {
      value: empty,
      label: t('facilities.rooms.emptyRooms'),
      sub: rooms.length
        ? `${((empty / rooms.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      icon: BedSingle,
      tone: 'orange' as const,
    },
    {
      value: `${avgOcc}%`,
      label: t('facilities.rooms.occupancyRate'),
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
        <SkeletonPageHeader title={t('facilities.rooms.title')} actions={['w-32', 'w-28']} />
        <SkeletonStatCards count={4} size="sm" />
        <SkeletonTablePanel toolbar tabs={4} columns={8} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <>
      {showAddModal && (
        <AddRoomModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false)
            reload()
          }}
        />
      )}
      {importing && (
        <FacilityImportDialog
          kind="rooms"
          onClose={() => setImporting(false)}
          onImported={reload}
        />
      )}
      <ConfirmDialog
        open={batchIds.length > 0}
        title={t('roomDeletion.batch')}
        message={t('roomDeletion.confirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        loading={batchBusy}
        onCancel={() => setBatchIds([])}
        onConfirm={async () => {
          setBatchBusy(true)
          try {
            const result = await roomApi.deleteBatch(batchIds)
            setBatchBlocked(result.blocked)
            setBatchIds([])
            notify(
              t('roomDeletion.result', {
                deleted: result.deleted.length,
                blocked: result.blocked.length,
              }),
              'success',
            )
            reload()
          } catch (error: any) {
            notify(error.message, 'error')
          } finally {
            setBatchBusy(false)
          }
        }}
      />
      {batchBlocked.length > 0 && (
        <ManagementDialog title={t('roomDeletion.reasons')} onClose={() => setBatchBlocked([])}>
          <ul className="space-y-3">
            {batchBlocked.map((item) => (
              <li key={item.roomId}>
                <strong>
                  {rooms.find((room) => room.id === item.roomId)?.code || item.roomId}
                </strong>
                :{' '}
                {item.code === 'ROOM_NOT_FOUND'
                  ? t('roomDeletion.notFound')
                  : item.usages
                      .map(
                        (usage) =>
                          `${t(`roomDeletion.usage.${usage.code}`, { defaultValue: usage.label })}: ${usage.count}`,
                      )
                      .join('; ')}
              </li>
            ))}
          </ul>
        </ManagementDialog>
      )}

      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Page header ── */}
        <div className="flex shrink-0 items-center justify-between !pb-0">
          <div>
            <h1 className="mt-0.5 text-[22px] font-semibold text-app">
              {t('facilities.rooms.title')}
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
                {t('facilities.rooms.add')}
              </button>
              <button
                type="button"
                className="rounded-xl border border-app-border bg-surface px-4 py-2.5 text-sm text-app"
                onClick={() => setImporting(true)}
              >
                {t('imports.open')}
              </button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
              <ExportButton
                tableId="facility-rooms"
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
              <SearchToolbar<{ building: string; floor: string }>
                className="shrink-0 border-b border-app-border px-4 py-3"
                keyword={search}
                onSearch={(value) => {
                  setSearch(value)
                  setCurrentPage(1)
                }}
                placeholder={t('facilities.rooms.searchPlaceholder')}
                filters={{ building: buildingFilter, floor: floorFilter }}
                defaultFilters={{ building: 'all', floor: 'all' }}
                onApply={(next) => {
                  setBuildingFilter(next.building)
                  setFloorFilter(next.building === 'all' ? 'all' : next.floor)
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
                  ...(floorFilter !== 'all'
                    ? [
                        {
                          key: 'floor' as const,
                          label: allFloors.find((f) => f.id === floorFilter)?.name ?? floorFilter,
                        },
                      ]
                    : []),
                ]}
                renderFields={(draft, setField) => (
                  <>
                    <SearchSelect
                      label={t('searchToolbar.fields.building')}
                      value={draft.building}
                      onChange={(value) => {
                        setField('building', value)
                        setField('floor', 'all')
                      }}
                      options={[
                        { value: 'all', label: t('facilities.floors.allBuildings') },
                        ...buildings.map((b) => ({ value: b.id, label: b.name })),
                      ]}
                    />
                    <SearchSelect
                      label={t('searchToolbar.fields.floor')}
                      value={draft.floor}
                      onChange={(value) => setField('floor', value)}
                      options={[
                        { value: 'all', label: t('facilities.rooms.allFloors') },
                        ...allFloors
                          .filter(
                            (f) => draft.building === 'all' || f.buildingId === draft.building,
                          )
                          .map((f) => ({ value: f.id, label: f.name })),
                      ]}
                    />
                  </>
                )}
              />
              <label className="flex items-center gap-3 border-b border-app-border px-4 py-2 text-sm text-app-muted">
                {t('roomTypes.name')}
                <select
                  className="rounded-lg border border-app-border bg-surface px-3 py-1.5 text-app"
                  value={roomTypeFilter}
                  onChange={(event) => {
                    setRoomTypeFilter(event.target.value)
                    setCurrentPage(1)
                  }}
                >
                  <option value="">{t('roomTypes.all')}</option>
                  {filterTypes.map((type) => (
                    <option key={type.id} value={type.id}>
                      {type.code} · {type.name}
                    </option>
                  ))}
                </select>
              </label>

              {/* Tabs */}
              <div role="tablist" className="flex shrink-0 border-b border-app-border px-2">
                {(
                  [
                    { id: 'all', label: t('facilities.rooms.all') },
                    { id: 'active', label: t('facilities.rooms.active') },
                    { id: 'empty', label: t('facilities.rooms.emptyBeds') },
                    { id: 'maintenance', label: t('facilities.rooms.maintenance') },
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

              <RoomTable
                onDeleteBatch={
                  hasPermission(user, PERMISSIONS.FACILITY_MANAGE) ? setBatchIds : undefined
                }
                rooms={rooms}
                totalItems={totalElements}
                currentPage={currentPage}
                pageSize={pageSize}
                isLoading={isLoading}
                onSelect={setSelectedRoom}
                onShowResidents={setResidentsRoom}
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
      {residentsRoom && (
        <RoomResidentsDialog room={residentsRoom} onClose={() => setResidentsRoom(null)} />
      )}
      {selectedRoom && (
        <DetailDialog
          title={`${t('facilities.rooms.detailPanel.title')} ${selectedRoom.code}`}
          onClose={() => setSelectedRoom(null)}
        >
          <RoomDetailPanel
            key={selectedRoom.id}
            room={selectedRoom}
            onClose={() => setSelectedRoom(null)}
            onUpdated={reload}
            onDeleted={() => {
              setSelectedRoom(null)
              reload()
            }}
          />
        </DetailDialog>
      )}
    </>
  )
}
