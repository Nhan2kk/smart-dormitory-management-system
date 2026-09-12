/*eslint-disable */
import { Briefcase, Download, Laptop, Pencil, Search, X, Loader2, Trash2, Plus } from 'lucide-react'
import { useState, useEffect } from 'react'
import type { BedRecord, RoomRecord, RoomStatus } from '../../../common/types/room.type'
import { Dropdown, Pagination, PermissionGate } from '../../../common/components'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useRooms } from '../hooks/useRooms'
import { roomApi } from '../api/room.api'
import { useBuildings } from '../../buildings/hooks/useBuildings'
import { useFloors } from '../../floors/hooks/useFloors'
import { useTranslation } from 'react-i18next'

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
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'info' | 'history'>('info')
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<RoomRecord>(room)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    setEditData(room)
  }, [room])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await roomApi.update(room.id, {
        price: editData.price,
        hasBunkBeds: editData.hasBunkBeds,
        capacity: editData.capacity,
        status: editData.status,
      })
      onUpdated()
      setIsEditing(false)
    } catch (e: any) {
      alert(e.message || 'Lỗi khi cập nhật phòng')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(t('facilities.rooms.detailPanel.deleteConfirm'))) return
    try {
      await roomApi.remove(room.id)
      onDeleted()
    } catch (e: any) {
      alert(e.message || 'Lỗi xóa phòng: ' + e.message)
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
    <div className="flex w-[384px] shrink-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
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
              className="flex h-8 w-8 items-center justify-center rounded-full text-danger transition hover:bg-danger/10"
              title={t('facilities.rooms.detailPanel.deleteRoom')}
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

      {/* Tabs */}
      <div className="flex border-b border-app-border px-2">
        <button
          type="button"
          onClick={() => setActiveTab('info')}
          className={`px-4 py-3 text-[13px] font-semibold transition ${activeTab === 'info' ? 'border-b-2 border-primary text-primary' : 'text-app-muted hover:text-app'}`}
        >
          {t('facilities.rooms.detailPanel.basicInfo')}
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
                  { label: t('facilities.rooms.detailPanel.roomName'), value: editData.type },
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
                    label: t('facilities.rooms.detailPanel.bedType'),
                    value: editData.hasBunkBeds
                      ? t('facilities.rooms.bunkBed')
                      : t('facilities.rooms.singleBed'),
                    editable: true,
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
                              await roomApi.update(room.id, { status: newStatus })
                              setEditData({ ...editData, status: newStatus })
                              onUpdated()
                            } catch (e: any) {
                              alert(e.message || 'Lỗi cập nhật trạng thái')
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
  const [area, setArea] = useState(25)

  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const { buildings } = useBuildings({ size: 10 })
  const { floors } = useFloors({ size: 10, buildingId }) // Fetch floors for selected building

  const handleSave = async () => {
    if (!code || !buildingId || !floorId) {
      return setErrorMsg(t('facilities.rooms.addModal.requiredFields'))
    }
    setIsSaving(true)
    setErrorMsg('')
    try {
      await roomApi.create({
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
      setErrorMsg(e.message || t('common.error'))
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

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-semibold text-app-muted">
                {t('facilities.rooms.detailPanel.bedCount')} <span className="text-danger">*</span>
              </label>
              <input
                type="number"
                value={capacity}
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
              onChange={(e) => setHasBunkBeds(e.target.checked)}
              className="h-4 w-4 rounded border-app-border text-primary focus:ring-primary"
            />
            <label htmlFor="hasBunkBeds" className="text-[13px] font-medium text-app">
              {t('facilities.rooms.addModal.useBunkBeds')}
            </label>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-danger bg-danger/10 p-3 text-[13px] text-danger mt-2">
              {errorMsg}
            </div>
          )}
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
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [floorFilter, setFloorFilter] = useState('all')
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'empty' | 'maintenance'>('all')
  const [selectedRoom, setSelectedRoom] = useState<RoomRecord | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const queryStatus = activeTab === 'all' ? '' : activeTab

  const { rooms, totalElements, isLoading, reload } = useRooms({
    page: currentPage - 1,
    size: pageSize,
    keyword: search,
    buildingId: buildingFilter === 'all' ? '' : buildingFilter,
    floorId: floorFilter === 'all' ? '' : floorFilter,
    status: queryStatus as RoomStatus | '',
  })

  const { buildings } = useBuildings({ size: 10 })
  const { floors } = useFloors({
    size: 10,
    buildingId: buildingFilter === 'all' ? '' : buildingFilter,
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
      accent: 'text-app',
      bar: null,
    },
    {
      value: active,
      label: t('facilities.rooms.active'),
      sub: rooms.length
        ? `${((active / rooms.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      accent: 'text-primary',
      bar: rooms.length ? (active / rooms.length) * 100 : 0,
    },
    {
      value: empty,
      label: t('facilities.rooms.emptyRooms'),
      sub: rooms.length
        ? `${((empty / rooms.length) * 100).toFixed(0)}% ${t('facilities.floors.onThisPage').toLowerCase()}`
        : '0%',
      accent: 'text-success',
      bar: rooms.length ? (empty / rooms.length) * 100 : 0,
    },
    {
      value: `${avgOcc}%`,
      label: t('facilities.rooms.occupancyRate'),
      sub: t('facilities.floors.averageOnPage'),
      accent: 'text-app',
      bar: parseFloat(avgOcc),
    },
  ]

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

      <div className="flex h-full flex-col overflow-hidden">
        {/* ── Page header ── */}
        <div className="flex shrink-0 items-center justify-between">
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
                    placeholder={t('facilities.rooms.searchPlaceholder')}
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
                <div className="w-36">
                  <Dropdown
                    value={floorFilter}
                    onChange={(val) => {
                      setFloorFilter(val)
                      setCurrentPage(1)
                    }}
                    options={[
                      { value: 'all', label: t('facilities.rooms.allFloors') },
                      ...floors.map((f) => ({ value: f.id, label: f.name })),
                    ]}
                  />
                </div>
              </div>

              {/* Tabs */}
              <div className="flex shrink-0 border-b border-app-border px-2">
                {(
                  [
                    { id: 'all', label: t('facilities.rooms.all') },
                    { id: 'active', label: t('facilities.rooms.active') },
                    { id: 'empty', label: t('facilities.rooms.emptyBeds') },
                    { id: 'maintenance', label: t('facilities.rooms.maintenance') },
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
                      <th className="px-5 py-3 font-semibold text-app-muted">
                        {t('facilities.floors.table.index')}
                      </th>
                      <th className="px-5 py-3 font-semibold text-app-muted">
                        {t('facilities.rooms.addModal.roomCode')}
                      </th>
                      <th className="px-5 py-3 font-semibold text-app-muted">
                        {t('facilities.rooms.detailPanel.roomName')}
                      </th>
                      <th className="px-5 py-3 text-center font-semibold text-app-muted">
                        {t('facilities.rooms.detailPanel.bedCount')}
                      </th>
                      <th className="px-5 py-3 font-semibold text-app-muted">
                        {t('facilities.rooms.table.price')}
                      </th>
                      <th className="px-5 py-3 text-center font-semibold text-app-muted">
                        {t('facilities.rooms.detailPanel.status')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-app-border">
                    {isLoading ? (
                      <tr>
                        <td colSpan={6} className="p-0">
                          <LoadingOverlay title={t('facilities.floors.loading')} />
                        </td>
                      </tr>
                    ) : rooms.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-app-muted">
                          {t('facilities.floors.noResults')}
                        </td>
                      </tr>
                    ) : (
                      rooms.map((room, idx) => {
                        const { label, cls } = STATUS_MAP(t)[room.status] || {
                          label: room.status,
                          cls: '',
                        }
                        const isSelected = selectedRoom?.id === room.id

                        return (
                          <tr
                            key={room.id}
                            onClick={() => setSelectedRoom(room)}
                            className={`cursor-pointer transition hover:bg-surface-muted ${isSelected ? 'bg-primary/10' : ''}`}
                          >
                            <td data-column="index" className="px-5 py-4 text-app-muted">
                              {(currentPage - 1) * pageSize + idx + 1}
                            </td>
                            <td className="px-5 py-4 font-semibold text-primary">{room.code}</td>
                            <td className="px-5 py-4 text-app-muted">{room.type}</td>
                            <td className="px-5 py-4 text-center font-medium text-app-muted">
                              {room.capacity}
                            </td>
                            <td className="px-5 py-4 font-medium text-app-muted">
                              {new Intl.NumberFormat('vi-VN').format(room.price || 0)} đ
                            </td>
                            <td data-column="status" className="px-5 py-4 text-center">
                              <span
                                className={`status-badge text-[13px] ${cls.replace('ring-1', '')}`}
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
                  totalItems={totalElements}
                  pageSize={pageSize}
                  onPageSizeChange={setPageSize}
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
              onUpdated={() => reload()}
              onDeleted={() => {
                setSelectedRoom(null)
                reload()
              }}
            />
          ) : (
            <div className="flex w-[384px] shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-app-border bg-surface-muted p-5 text-center text-app-muted">
              <span className="mb-2 text-[22px]">🏢</span>
              <p className="text-[13px]">{t('facilities.rooms.detailPanel.selectPrompt')}</p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
