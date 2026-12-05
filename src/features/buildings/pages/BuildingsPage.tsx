import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
/*eslint-disable */
import {
  BedSingle,
  Building2,
  DoorOpen,
  Gauge,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import type { BuildingRecord, DataTableSort, FloorRecord } from '../../../common/types'
import {
  ConfirmDialog,
  Dropdown,
  MoneyInput,
  PageSkeleton,
  PermissionGate,
  PriceSourceBadge,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  StatCard,
  StatCardGrid,
  RefreshButton,
} from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useBuildings } from '../hooks/useBuildings'
import { buildingApi, type BuildingGenderValue, type FloorGenderValue } from '../api/building.api'
import { floorApi } from '../../floors/api/floor.api'
import { BuildingTable } from '../components/BuildingTable'
import { TermFloorGenderSection } from '../components/TermFloorGenderSection'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

// ─── Helpers ───────────────────────────────────────────────────────────────
const GENDER_BADGE: Record<string, string> = {
  male: 'bg-secondary/10 text-secondary ring-1 ring-secondary/30',
  female: 'bg-danger/10 text-danger ring-1 ring-danger/30',
  mixed: 'bg-primary/10 text-primary ring-1 ring-primary/30',
  none: 'bg-surface-muted text-app-muted ring-1 ring-app-border',
}

/** Lựa chọn giới tính cấp tòa: cả tòa nam / cả tòa nữ / phân khu theo từng tầng. */
function buildingGenderOptions(t: (key: string) => string) {
  return (['by_floor', 'male', 'female'] as const).map((value) => ({
    value,
    label: t(`facilities.buildings.genderOption.${value}`),
  }))
}

function computeStats(buildings: BuildingRecord[]) {
  const totalBuildings = buildings.length
  const totalFloors = buildings.reduce((s, b) => s + b.floors, 0)
  const totalRooms = buildings.reduce((s, b) => s + b.rooms, 0)
  const occupiedRooms = buildings.reduce((s, b) => s + b.occupiedRooms, 0)
  const emptyRooms = totalRooms - occupiedRooms
  const occupancyRate = totalRooms > 0 ? ((occupiedRooms / totalRooms) * 100).toFixed(1) : '0.0'
  return { totalBuildings, totalFloors, totalRooms, occupiedRooms, emptyRooms, occupancyRate }
}

function BuildingDetailPanel({
  building,
  onClose,
  onUpdated,
  onDeleted,
}: {
  building: BuildingRecord
  onClose: () => void
  onUpdated: () => void
  onDeleted: () => void
}) {
  const { notify } = useAppStore()
  const [currentStatus, setCurrentStatus] = useState(building.status)
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<BuildingRecord>(building)
  const [isSaving, setIsSaving] = useState(false)
  // Phân khu giới tính từng tầng — chỉ chỉnh ở đây (màn quản lý tầng chỉ thừa kế).
  const [floorList, setFloorList] = useState<FloorRecord[]>([])
  const [floorGenders, setFloorGenders] = useState<Record<string, FloorGenderValue>>({})
  const originalGenders = (floors: FloorRecord[]) =>
    Object.fromEntries(floors.map((f) => [f.id, (f.gender ?? 'none') as FloorGenderValue]))
  // Giới tính cấp tòa suy ra từ các tầng đang chọn: cùng nam/nữ → cả tòa, ngược lại → theo từng tầng.
  const draftValues = Object.values(floorGenders)
  const genderValue: BuildingGenderValue =
    draftValues.length > 0 &&
    draftValues.every((v) => v === draftValues[0]) &&
    draftValues[0] !== 'none'
      ? (draftValues[0] as 'male' | 'female')
      : 'by_floor'
  const changedFloors = floorList.filter((f) => floorGenders[f.id] !== (f.gender ?? 'none'))

  useEffect(() => {
    setEditData(building)
    setCurrentStatus(building.status)
  }, [building])

  useEffect(() => {
    let cancelled = false
    floorApi
      .getAll({ buildingId: building.id, size: 100, sortBy: 'name', sortDirection: 'asc' })
      .then((res) => {
        if (cancelled) return
        setFloorList(res.content)
        setFloorGenders(originalGenders(res.content))
      })
      .catch(() => {
        if (!cancelled) setFloorList([])
      })
    return () => {
      cancelled = true
    }
  }, [building])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await buildingApi.update(building.id, {
        name: editData.name,
        baseRoomPrice: editData.baseRoomPrice,
        status: currentStatus,
      })
      if (changedFloors.length > 0) {
        await buildingApi.updateFloorGenders(
          building.id,
          changedFloors.map((f) => ({ floorId: f.id, gender: floorGenders[f.id] })),
        )
        setFloorList((list) =>
          list.map((f) =>
            floorGenders[f.id] === undefined
              ? f
              : {
                  ...f,
                  gender:
                    floorGenders[f.id] === 'none'
                      ? null
                      : (floorGenders[f.id] as 'male' | 'female'),
                },
          ),
        )
      }
      onUpdated()
      setIsEditing(false)
    } catch (e: any) {
      notify(e.message || 'Lỗi khi cập nhật', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const handleStatusToggle = async () => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'
    try {
      await buildingApi.update(building.id, {
        name: editData.name,
        baseRoomPrice: editData.baseRoomPrice,
        status: newStatus,
      })
      setCurrentStatus(newStatus)
      onUpdated()
    } catch (e: any) {
      notify(e.message || 'Lỗi khi cập nhật trạng thái', 'error')
    }
  }

  const { t } = useTranslation()

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const handleDelete = () => setConfirmDeleteOpen(true)
  const confirmDelete = async () => {
    setDeleting(true)
    try {
      await buildingApi.remove(building.id)
      onDeleted()
    } catch (e: any) {
      notify(e.message || 'Lỗi khi xóa tòa nhà', 'error')
    } finally {
      setDeleting(false)
      setConfirmDeleteOpen(false)
    }
  }

  const totalBeds = building.rooms * 4 // mock for UI

  return (
    <div className="flex max-h-[90vh] w-full max-w-2xl min-h-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
      <ConfirmDialog
        open={confirmDeleteOpen}
        tone="danger"
        title={t('common.confirmDeleteTitle')}
        message={t('facilities.buildings.detailPanel.deleteConfirm')}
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
            {t('facilities.buildings.detailPanel.title')}
          </p>
          <p className="mt-0.5 text-[13px] text-app-muted">{editData.name}</p>
        </div>
        <div className="flex items-center gap-1">
          <PermissionGate permission={PERMISSIONS.BUILDING_MANAGE}>
            <button
              type="button"
              onClick={handleDelete}
              className="flex h-8 w-8 items-center justify-center rounded-full text-danger transition hover:bg-danger/10"
              title={t('facilities.buildings.detailPanel.deleteBuilding')}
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
            {t('facilities.buildings.detailPanel.status')}
          </span>
          <span
            className={`status-badge text-[13px] ${
              currentStatus === 'active'
                ? 'bg-success/10 text-success ring-1 ring-success/30'
                : 'bg-surface-muted text-app-muted ring-1 ring-app-border'
            }`}
          >
            {currentStatus === 'active'
              ? t('facilities.buildings.active')
              : t('facilities.buildings.inactive')}
          </span>
        </div>

        {/* Stat chips */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { value: editData.floors, label: t('facilities.buildings.detailPanel.floors') },
            { value: editData.rooms, label: t('facilities.buildings.detailPanel.rooms') },
            { value: totalBeds, label: t('facilities.buildings.detailPanel.beds') },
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
              {t('facilities.buildings.detailPanel.occupancyRate')}
            </span>
            <span className="text-[13px] font-bold text-app">{editData.occupancyRate}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
            <div
              className="h-2 rounded-full bg-primary transition-all duration-500"
              style={{ width: `${editData.occupancyRate}%` }}
            />
          </div>
          <p className="mt-1.5 text-[13px] text-app-muted">
            {t('facilities.buildings.roomOccupied', {
              occupied: editData.occupiedRooms,
              total: editData.rooms,
            })}
          </p>
        </div>

        {/* Info list */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-semibold text-app">
              {t('facilities.buildings.detailPanel.basicInfo')}
            </h3>
            <PermissionGate permission={PERMISSIONS.BUILDING_MANAGE}>
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition ${isEditing ? 'bg-primary/10 text-primary' : 'text-app-muted hover:bg-surface-muted hover:text-app-muted'}`}
                title={t('facilities.buildings.detailPanel.editInfo')}
              >
                <Pencil size={13} />
              </button>
            </PermissionGate>
          </div>
          <div className="flex flex-col divide-y divide-app-border rounded-xl border border-app-border">
            {[
              {
                label: t('facilities.buildings.detailPanel.buildingName'),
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
                label: t('facilities.buildings.detailPanel.floorCount'),
                value: `${editData.floors} ${t('facilities.buildings.detailPanel.floors').toLowerCase()}`,
                editable: false,
              },
              {
                label: t('facilities.buildings.detailPanel.roomCount'),
                value: `${editData.rooms} ${t('facilities.buildings.detailPanel.rooms').toLowerCase()}`,
                editable: false,
              },
              {
                // Hiển thị: tổng hợp thực tế từ phân khu các tầng. Sửa: áp nam/nữ cho cả tòa hoặc để theo từng tầng.
                label: t('facilities.buildings.table.gender'),
                value: (
                  <span
                    className={`status-badge ${GENDER_BADGE[editData.genderSummary ?? 'none']}`}
                  >
                    {t(`facilities.buildings.gender.${editData.genderSummary ?? 'none'}`)}
                  </span>
                ),
                editable: true,
                renderEdit: () => (
                  <div className="w-full">
                    <Dropdown
                      value={genderValue}
                      onChange={(v) => {
                        // Chọn nam/nữ = áp nhanh cho mọi tầng bên dưới; "theo từng tầng" = chỉnh riêng từng tầng.
                        if (v === 'male' || v === 'female') {
                          setFloorGenders(Object.fromEntries(floorList.map((f) => [f.id, v])))
                        }
                      }}
                      options={buildingGenderOptions(t)}
                    />
                    <p className="mt-1 text-left text-[12px] font-normal text-app-muted">
                      {t('facilities.buildings.genderEditHint')}
                    </p>
                  </div>
                ),
              },
              {
                label: t('facilities.buildings.detailPanel.basePrice'),
                value: (
                  <div className="flex flex-col items-end gap-0.5">
                    <span>
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(editData.baseRoomPrice)}
                    </span>
                    <PriceSourceBadge updatedAt={editData.priceUpdatedAt} />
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
                      {t('facilities.priceSource.buildingHint')}
                    </p>
                  </div>
                ),
              },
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

        {/* Phân khu giới tính theo tầng */}
        <div className="flex flex-col gap-2">
          <div className="px-1">
            <h3 className="text-sm font-semibold text-app">
              {t('facilities.buildings.floorGenderTitle')}
            </h3>
            <p className="text-[12px] text-app-muted">
              {t('facilities.buildings.floorGenderHint')}
            </p>
          </div>
          {floorList.length === 0 ? (
            <p className="rounded-xl border border-app-border px-4 py-3 text-[13px] text-app-muted">
              {t('facilities.buildings.noFloors')}
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-app-border rounded-xl border border-app-border">
              {floorList.map((floor) => {
                const value = floorGenders[floor.id] ?? floor.gender ?? 'none'
                const changed = value !== (floor.gender ?? 'none')
                return (
                  <div
                    key={floor.id}
                    className="flex min-h-[44px] items-center justify-between gap-3 px-4 py-2"
                  >
                    <span className="min-w-0 truncate text-[13px] font-medium text-app">
                      {floor.name}
                      {floor.symbol ? (
                        <span className="text-app-muted"> · {floor.symbol}</span>
                      ) : null}
                      {changed && <span className="ml-1 text-[12px] text-warning">•</span>}
                    </span>
                    {isEditing ? (
                      <div className="w-40 shrink-0">
                        <Dropdown
                          value={value}
                          onChange={(v) =>
                            setFloorGenders((current) => ({
                              ...current,
                              [floor.id]: v as FloorGenderValue,
                            }))
                          }
                          options={(['none', 'male', 'female'] as const).map((g) => ({
                            value: g,
                            label: t(`facilities.floors.gender.${g}`),
                          }))}
                        />
                      </div>
                    ) : (
                      <span className={`status-badge shrink-0 text-[12px] ${GENDER_BADGE[value]}`}>
                        {t(`facilities.floors.gender.${value}`)}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Phân khu giới tính cho kỳ lưu trú sắp tới */}
        <TermFloorGenderSection buildingId={building.id} />

        {/* Status toggle */}
        <PermissionGate permission={PERMISSIONS.BUILDING_MANAGE}>
          <div
            onClick={handleStatusToggle}
            className="flex cursor-pointer items-center justify-between rounded-xl border border-app-border bg-surface-muted px-4 py-3 transition hover:bg-surface-muted"
          >
            <div>
              <p className="text-[13px] font-semibold text-app">
                {t('facilities.buildings.detailPanel.statusToggle')}
              </p>
              <p className="text-[13px] text-app-muted">
                {t('facilities.buildings.detailPanel.statusDesc')}
              </p>
            </div>
            <div
              className={`relative h-5 w-9 rounded-full transition-colors ${currentStatus === 'active' ? 'bg-primary' : 'bg-surface-muted'}`}
            >
              <div
                className={`absolute top-0.5 h-4 w-4 rounded-full bg-surface shadow transition-all ${currentStatus === 'active' ? 'left-4' : 'left-0.5'}`}
              />
            </div>
          </div>
        </PermissionGate>
      </div>

      {/* ── Footer ── */}
      {isEditing && (
        <div className="border-t border-app-border bg-surface p-4 flex gap-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => {
              setEditData(building)
              setFloorGenders(originalGenders(floorList))
              setIsEditing(false)
            }}
            className="flex-1 rounded-lg border border-app-border py-2 text-[13px] font-semibold text-app transition hover:bg-surface-muted disabled:opacity-50"
          >
            {t('facilities.buildings.detailPanel.cancel')}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="flex-[1.5] flex items-center justify-center gap-2 rounded-lg bg-primary py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary disabled:opacity-50"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            {t('facilities.buildings.detailPanel.save')}
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Add Building Modal ──────────────────────────────────────────────────────────
function AddBuildingModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [name, setName] = useState('')
  const [baseRoomPrice, setBaseRoomPrice] = useState(1500000)
  const [status, setStatus] = useState<'active' | 'inactive'>('active')
  const [gender, setGender] = useState<BuildingGenderValue>('by_floor')
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    if (!name) return notify(t('facilities.buildings.addModal.nameRequired'), 'error')
    setIsSaving(true)
    try {
      await buildingApi.create({ name, baseRoomPrice, status, gender })
      onSuccess()
    } catch (e: any) {
      notify(e.message || 'Lỗi khi tạo tòa nhà', 'error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-5">
          <p className="mt-0.5 text-[18px] font-semibold text-app">
            {t('facilities.buildings.addModal.title')}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted"
          >
            <X size={15} />
          </button>
        </div>
        <div className="p-6 flex flex-col gap-4 text-[13px] text-app-muted">
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">
              {t('facilities.buildings.addModal.buildingName')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('facilities.buildings.addModal.namePlaceholder')}
              className="w-full h-[var(--control-height)] rounded-[var(--control-radius)] border border-app-border bg-surface-muted px-3 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">
              {t('facilities.buildings.addModal.basePrice')}
            </label>
            <MoneyInput
              value={baseRoomPrice}
              onChange={(value) => setBaseRoomPrice(value ?? 0)}
              placeholder={t('facilities.buildings.addModal.pricePlaceholder')}
              className="w-full h-[var(--control-height)] rounded-[var(--control-radius)] border border-app-border bg-surface-muted px-3 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">
              {t('facilities.buildings.addModal.status')}
            </label>
            <Dropdown
              value={status}
              onChange={(v) => setStatus(v as 'active' | 'inactive')}
              options={[
                { value: 'active', label: t('facilities.buildings.active') },
                { value: 'inactive', label: t('facilities.buildings.inactive') },
              ]}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">
              {t('facilities.buildings.table.gender')}
            </label>
            <Dropdown
              value={gender}
              onChange={(v) => setGender(v as BuildingGenderValue)}
              options={buildingGenderOptions(t)}
            />
            <p className="text-[12px]">{t('facilities.buildings.genderHint')}</p>
          </div>
        </div>
        <div className="border-t border-app-border bg-surface-muted p-4">
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="whitespace-nowrap rounded-lg border border-app-border px-4 py-2 text-[13px] font-semibold text-app-muted transition hover:bg-surface-muted disabled:opacity-50"
            >
              {t('facilities.buildings.addModal.cancel')}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary disabled:opacity-50"
            >
              {isSaving && <Loader2 size={14} className="animate-spin" />}
              {t('facilities.buildings.addModal.save')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main page ──────────────────────────────────────────────────────────────
export function BuildingsPage() {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingRecord | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)

  const queryStatus = statusFilter === 'all' ? '' : statusFilter

  const { buildings, totalElements, isLoading, reload } = useBuildings({
    page: currentPage - 1,
    size: pageSize,
    keyword: search,
    status: queryStatus as 'active' | 'inactive' | '',
    sortBy: sort?.key,
    sortDirection: sort?.order,
  })

  useReportExportSource('facility-buildings', (page) =>
    buildingApi.getAll({
      keyword: search,
      status: queryStatus as 'active' | 'inactive' | '',
      sortBy: sort?.key,
      sortDirection: sort?.order,
      page,
      size: 100,
    }),
  )

  // Computing stats based on the current page for visual purposes.
  // In a real app with large data, this should come from a dedicated stats API.
  const stats = computeStats(buildings)

  const STAT_CARDS = [
    {
      value: totalElements,
      label: t('facilities.buildings.totalBuildings'),
      sub: t('facilities.buildings.matchedFilter'),
      icon: Building2,
      tone: 'blue' as const,
    },
    {
      value: stats.totalFloors,
      label: t('facilities.buildings.totalFloors'),
      sub: t('facilities.buildings.onThisPage'),
      icon: Layers,
      tone: 'violet' as const,
    },
    {
      value: stats.totalRooms,
      label: t('facilities.buildings.totalRooms'),
      sub: t('facilities.buildings.onThisPage'),
      icon: DoorOpen,
      tone: 'blue' as const,
    },
    {
      value: stats.emptyRooms,
      label: t('facilities.buildings.emptyRooms'),
      sub: t('facilities.buildings.currentAvailable'),
      icon: BedSingle,
      tone: 'orange' as const,
    },
    {
      value: `${stats.occupancyRate}%`,
      label: t('facilities.buildings.occupancyRate'),
      sub: t('facilities.buildings.averageOnPage'),
      icon: Gauge,
      tone: 'green' as const,
    },
  ]

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(isLoading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full flex-col gap-3 overflow-hidden">
        <SkeletonPageHeader title={t('facilities.buildings.title')} actions={['w-32', 'w-28']} />
        <SkeletonStatCards count={5} size="sm" />
        <SkeletonTablePanel toolbar columns={7} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <>
      {showAddModal && (
        <AddBuildingModal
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
              {t('facilities.buildings.title')}
            </h1>
          </div>
          <div className="app-page-actions flex flex-wrap items-center justify-end gap-2">
            <PermissionGate permission={PERMISSIONS.BUILDING_MANAGE}>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-semibold text-on-primary shadow-sm transition hover:bg-primary"
              >
                <Plus size={14} />
                {t('facilities.buildings.add')}
              </button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.BUILDING_MANAGE}>
              <ExportButton
                tableId="facility-buildings"
                disabled={isLoading}
                type="button"

                className="flex items-center gap-2 rounded-xl border border-app-border bg-surface px-4 py-2.5 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
              />
            </PermissionGate>
            <RefreshButton onClick={() => void reload()} loading={isLoading} />
          </div>
        </div>

        {/* ── Main content ── */}
        <div className="flex min-h-0 flex-1 gap-2 overflow-hidden">
          {/* Left column */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            {/* Stat cards — no icon */}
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

            {/* Quick actions — pill buttons
          <div className="flex shrink-0 items-center gap-3 rounded-xl border border-app-border bg-surface px-5 py-3.5 shadow-sm">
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
                <div className="relative max-w-xs flex-1">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-app-muted"
                  />
                  <input
                    type="text"
                    placeholder={t('facilities.buildings.searchPlaceholder')}
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value)
                      setCurrentPage(1)
                    }}
                    className="h-[var(--control-height)] w-full rounded-[var(--control-radius)] border border-app-border bg-surface-muted pl-8 pr-3 text-[13px] text-app placeholder:text-app-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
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
                      { value: 'all', label: t('facilities.buildings.allStatuses') },
                      { value: 'active', label: t('facilities.buildings.active') },
                      { value: 'inactive', label: t('facilities.buildings.inactive') },
                    ]}
                  />
                </div>
              </div>

              <BuildingTable
                buildings={buildings}
                totalItems={totalElements}
                currentPage={currentPage}
                pageSize={pageSize}
                isLoading={isLoading}
                onSelect={setSelectedBuilding}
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
      {selectedBuilding && (
        <DetailDialog
          title={t('facilities.buildings.detailPanel.title')}
          onClose={() => setSelectedBuilding(null)}
        >
          <BuildingDetailPanel
            key={selectedBuilding.id}
            building={selectedBuilding}
            onClose={() => setSelectedBuilding(null)}
            onUpdated={reload}
            onDeleted={() => {
              setSelectedBuilding(null)
              reload()
            }}
          />
        </DetailDialog>
      )}
    </>
  )
}
