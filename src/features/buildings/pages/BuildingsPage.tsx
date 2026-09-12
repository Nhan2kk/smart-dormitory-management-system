/*eslint-disable */
import { Download, Plus, Search, X, Pencil, Trash2, Loader2 } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import type { BuildingRecord } from '../../../common/types'
import { Dropdown, Pagination, PermissionGate } from '../../../common/components'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { useBuildings } from '../hooks/useBuildings'
import { buildingApi } from '../api/building.api'

// ─── Helpers ───────────────────────────────────────────────────────────────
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
  const [currentStatus, setCurrentStatus] = useState(building.status)
  const [isEditing, setIsEditing] = useState(false)
  const [editData, setEditData] = useState<BuildingRecord>(building)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    setEditData(building)
    setCurrentStatus(building.status)
  }, [building])

  const handleSave = async () => {
    setIsSaving(true)
    setErrorMsg('')
    try {
      await buildingApi.update(building.id, {
        name: editData.name,
        baseRoomPrice: editData.baseRoomPrice,
      })
      onUpdated()
      setIsEditing(false)
    } catch (e: any) {
      setErrorMsg(e.message || 'Lỗi khi cập nhật')
    } finally {
      setIsSaving(false)
    }
  }

  const handleStatusToggle = async () => {
    const newStatus = currentStatus === 'active' ? 'inactive' : 'active'
    try {
      await buildingApi.update(building.id, { status: newStatus })
      setCurrentStatus(newStatus)
      onUpdated()
    } catch (e: any) {
      alert(e.message || 'Lỗi khi cập nhật trạng thái')
    }
  }

  const { t } = useTranslation()

  const handleDelete = async () => {
    if (!window.confirm(t('facilities.buildings.detailPanel.deleteConfirm'))) return
    try {
      await buildingApi.remove(building.id)
      onDeleted()
    } catch (e: any) {
      alert(e.message || 'Lỗi khi xóa tòa nhà')
    }
  }

  const totalBeds = building.rooms * 4 // mock for UI

  return (
    <div className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-xl border border-app-border bg-surface shadow-xl">
      {/* ── Header ── */}
      <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-app">
            {t('facilities.buildings.detailPanel.title')}
          </p>
          <p className="mt-0.5 text-[13px] text-app-muted">{editData.name}</p>
        </div>
        <div className="flex items-center gap-1">
          <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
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
            className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted transition hover:bg-surface-muted hover:text-app-muted"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        {errorMsg && (
          <div className="rounded-lg bg-danger/10 p-3 text-[13px] text-danger">{errorMsg}</div>
        )}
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
            <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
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
                label: t('facilities.buildings.detailPanel.basePrice'),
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

        {/* Status toggle */}
        <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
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
  const [name, setName] = useState('')
  const [baseRoomPrice, setBaseRoomPrice] = useState(1500000)
  const [status, setStatus] = useState<'active' | 'inactive'>('active')
  const [isSaving, setIsSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const handleSave = async () => {
    if (!name) return setErrorMsg(t('facilities.buildings.addModal.nameRequired'))
    setIsSaving(true)
    setErrorMsg('')
    try {
      await buildingApi.create({ name, baseRoomPrice, status })
      onSuccess()
    } catch (e: any) {
      setErrorMsg(e.message || 'Lỗi khi tạo tòa nhà')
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
          {errorMsg && <div className="rounded-lg bg-danger/10 p-3 text-danger">{errorMsg}</div>}
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">
              {t('facilities.buildings.addModal.buildingName')}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('facilities.buildings.addModal.namePlaceholder')}
              className="w-full rounded-xl border border-app-border bg-surface-muted px-3 py-2 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="font-semibold text-app">
              {t('facilities.buildings.addModal.basePrice')}
            </label>
            <input
              type="number"
              value={baseRoomPrice}
              onChange={(e) => setBaseRoomPrice(Number(e.target.value) || 0)}
              placeholder={t('facilities.buildings.addModal.pricePlaceholder')}
              className="w-full rounded-xl border border-app-border bg-surface-muted px-3 py-2 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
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
        </div>
        <div className="border-t border-app-border bg-surface-muted p-4">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="flex-1 rounded-lg border border-app-border py-2 text-[13px] font-semibold text-app-muted transition hover:bg-surface-muted disabled:opacity-50"
            >
              {t('facilities.buildings.addModal.cancel')}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="flex-[1.5] flex items-center justify-center gap-2 rounded-lg bg-primary py-2 text-[13px] font-semibold text-on-primary transition hover:bg-primary disabled:opacity-50"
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
  const [statusFilter, setStatusFilter] = useState('all')
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'inactive'>('all')
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingRecord | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const queryStatus = activeTab === 'all' ? (statusFilter === 'all' ? '' : statusFilter) : activeTab

  const { buildings, totalElements, isLoading, reload } = useBuildings({
    page: currentPage - 1,
    size: pageSize,
    keyword: search,
    status: queryStatus as 'active' | 'inactive' | '',
  })

  // Computing stats based on the current page for visual purposes.
  // In a real app with large data, this should come from a dedicated stats API.
  const stats = computeStats(buildings)

  const STAT_CARDS = [
    {
      value: totalElements,
      label: t('facilities.buildings.totalBuildings'),
      sub: t('facilities.buildings.matchedFilter'),
      accent: 'text-app',
    },
    {
      value: stats.totalFloors,
      label: t('facilities.buildings.totalFloors'),
      sub: t('facilities.buildings.onThisPage'),
      accent: 'text-app',
    },
    {
      value: stats.totalRooms,
      label: t('facilities.buildings.totalRooms'),
      sub: t('facilities.buildings.onThisPage'),
      accent: 'text-app',
    },
    {
      value: stats.emptyRooms,
      label: t('facilities.buildings.emptyRooms'),
      sub: t('facilities.buildings.currentAvailable'),
      accent: 'text-secondary',
    },
    {
      value: `${stats.occupancyRate}%`,
      label: t('facilities.buildings.occupancyRate'),
      sub: t('facilities.buildings.averageOnPage'),
      accent: stats.occupancyRate >= '75' ? 'text-success' : 'text-warning',
    },
  ]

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
        <div className="flex shrink-0 items-center justify-between">
          <div>
            <h1 className="mt-0.5 text-[22px] font-semibold text-app">
              {t('facilities.buildings.title')}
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
                {t('facilities.buildings.add')}
              </button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border border-app-border bg-surface px-4 py-2.5 text-[13px] font-medium text-app-muted transition hover:bg-surface-muted"
              >
                <Download size={14} />
                {t('facilities.buildings.export')}
              </button>
            </PermissionGate>
          </div>
        </div>

        {/* ── Main content ── */}
        <div className="flex min-h-0 flex-1 gap-4 overflow-hidden pt-2">
          {/* Left column */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            {/* Stat cards — no icon */}
            <div className="grid grid-cols-5 gap-3">
              {STAT_CARDS.map((card, i) => (
                <div
                  key={i}
                  className="flex flex-col justify-between rounded-xl border border-app-border bg-surface p-4 shadow-sm"
                >
                  <p className="text-[13px] font-semibold text-app-muted">{card.label}</p>
                  <p className={`mt-1 text-[22px] font-semibold ${card.accent}`}>{card.value}</p>
                  <p className="mt-1.5 text-[13px] text-app-muted">{card.sub}</p>
                </div>
              ))}
            </div>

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
                    className="w-full rounded-xl border border-app-border bg-surface-muted py-2 pl-8 pr-3 text-[13px] text-app placeholder:text-app-muted focus:bg-surface focus:outline-none focus:ring-2 focus:ring-app-border"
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

              {/* Tabs */}
              <div className="flex shrink-0 border-b border-app-border px-2">
                {(
                  [
                    { id: 'all', label: t('facilities.buildings.all') },
                    {
                      id: 'active',
                      label: t('facilities.buildings.active'),
                    },
                    {
                      id: 'inactive',
                      label: t('facilities.buildings.inactive'),
                    },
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
                        t('facilities.buildings.table.index'),
                        t('facilities.buildings.table.building'),
                        t('facilities.buildings.table.floors'),
                        t('facilities.buildings.table.rooms'),
                        t('facilities.buildings.table.occupancyRate'),
                        t('facilities.buildings.table.basePrice'),
                        t('facilities.buildings.table.status'),
                      ].map((col) => (
                        <th
                          key={col}
                          className="px-5 py-2.5 text-left text-[13px] font-bold tracking-wide text-app-muted"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="p-0">
                          <LoadingOverlay title={t('facilities.buildings.loading')} />
                        </td>
                      </tr>
                    ) : buildings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-[13px] text-app-muted">
                          {t('facilities.buildings.noResults')}
                        </td>
                      </tr>
                    ) : (
                      buildings.map((building, idx) => (
                        <tr
                          key={building.id}
                          onClick={() => setSelectedBuilding(building)}
                          data-selected={selectedBuilding?.id === building.id || undefined}
                          className="cursor-pointer border-b border-app-border transition-colors last:border-0"
                        >
                          <td
                            data-column="index"
                            className="px-5 py-3.5 text-[13px] text-app-muted"
                          >
                            {(currentPage - 1) * pageSize + idx + 1}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2.5">
                              {/* Building avatar */}
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-[13px] font-bold text-on-primary">
                                {building.name.charAt(0)}
                              </div>
                              <span className="font-semibold text-app">{building.name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[13px] font-bold text-app-muted">
                              {building.floors}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-app-muted">{building.rooms}</td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-muted">
                                <div
                                  className="h-1.5 rounded-full bg-primary"
                                  style={{ width: `${building.occupancyRate}%` }}
                                />
                              </div>
                              <span className="min-w-[40px] text-right text-[13px] font-semibold text-app-muted">
                                {building.occupancyRate}%
                              </span>
                            </div>
                            <p className="mt-0.5 text-[13px] text-app-muted">
                              {building.occupiedRooms}/{building.rooms}{' '}
                              {t('facilities.buildings.detailPanel.rooms').toLowerCase()}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-app-muted font-medium">
                            {new Intl.NumberFormat('vi-VN').format(building.baseRoomPrice)} đ
                          </td>
                          <td data-column="status" className="px-5 py-3.5">
                            <span
                              className={`status-badge text-[13px] ${
                                building.status === 'active'
                                  ? 'bg-success/10 text-success ring-1 ring-success/30'
                                  : 'bg-surface-muted text-app-muted ring-1 ring-app-border'
                              }`}
                            >
                              {building.status === 'active'
                                ? t('facilities.buildings.active')
                                : t('facilities.buildings.inactive')}
                            </span>
                          </td>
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
          {selectedBuilding && (
            <BuildingDetailPanel
              key={selectedBuilding.id}
              building={selectedBuilding}
              onClose={() => setSelectedBuilding(null)}
              onUpdated={() => {
                reload()
                // Optionally update selected building to reflect changes immediately
              }}
              onDeleted={() => {
                setSelectedBuilding(null)
                reload()
              }}
            />
          )}
        </div>
      </div>
    </>
  )
}
