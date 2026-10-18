import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { Download, Loader2, Plus, Trash2, X } from 'lucide-react'
import type { TFunction } from 'i18next'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'

import {
  Button,
  ConfirmDialog,
  Dropdown,
  PageSkeleton,
  PermissionGate,
  SearchSelect,
  SearchToolbar,
  Skeleton,
  SkeletonPageHeader,
  SkeletonTablePanel,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { getErrorMessage } from '../../../common/services/interceptor'
import { useAssets } from '../hooks/useAssets'
import { assetApi, type MaintenanceHistoryItem } from '../api/asset.api'
import { roomApi } from '../../rooms/api/room.api'
import { useBuildings } from '../../buildings/hooks/useBuildings'
import { useFloors } from '../../floors/hooks/useFloors'
import { useRooms } from '../../rooms/hooks/useRooms'
import type { AssetRecord, AssetStatus, AssetCondition } from '../../../common/types/asset.type'
import type { DataTableSort } from '../../../common/types'
import { AssetTable, BedTable, type ManagedBed } from '../components/AssetTables'
import { formatDate } from '../../../common/utils/date'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

const BED_STATUS_MAP = (t: TFunction): Record<string, { label: string; cls: string }> => ({
  empty: {
    label: t('facilities.assets.bedStatus.empty'),
    cls: 'soft-success',
  },
  occupied: {
    label: t('facilities.assets.bedStatus.occupied'),
    cls: 'soft-primary',
  },
  reserved: {
    label: t('facilities.assets.bedStatus.reserved'),
    cls: 'soft-accent',
  },
  maintenance: {
    label: t('facilities.assets.bedStatus.maintenance'),
    cls: 'soft-warning',
  },
  available: {
    label: t('facilities.assets.bedStatus.available'),
    cls: 'soft-success',
  },
  inactive: {
    label: t('facilities.assets.bedStatus.inactive'),
    cls: 'bg-surface-muted text-app-muted',
  },
})

const CONDITION_MAP = (t: TFunction): Record<AssetCondition, { label: string; cls: string }> => ({
  good: {
    label: t('facilities.assets.conditionMap.good'),
    cls: 'soft-success',
  },
  damaged: {
    label: t('facilities.assets.conditionMap.damaged'),
    cls: 'soft-danger',
  },
  maintenance: {
    label: t('facilities.assets.conditionMap.maintenance'),
    cls: 'soft-warning',
  },
})

const STATUS_MAP = (t: TFunction): Record<AssetStatus, { label: string; cls: string }> => ({
  active: {
    label: t('facilities.assets.statusMap.active'),
    cls: 'soft-primary',
  },
  inactive: {
    label: t('facilities.assets.statusMap.inactive'),
    cls: 'bg-surface-muted text-app-muted',
  },
})

const PAGE_SIZE = 20

// ─── Modal Chi Tiết Tài Sản ──────────────────────────────────────────────────
function AssetModal({
  asset,
  onClose,
  onUpdated,
  onDeleted,
}: {
  asset: AssetRecord
  onClose: () => void
  onUpdated: () => void
  onDeleted: () => void
}) {
  const { notify } = useAppStore()
  const { t } = useTranslation()
  const [tab, setTab] = useState<'info' | 'history'>('info')
  const [condition, setCondition] = useState<AssetCondition>(asset.condition)
  const [status, setStatus] = useState<AssetStatus>(asset.status)
  const [isSaving, setIsSaving] = useState(false)
  const [history, setHistory] = useState<MaintenanceHistoryItem[]>([])

  useEffect(() => {
    if (tab === 'history') {
      assetApi
        .getMaintenanceHistory(asset.id)
        .then(setHistory)
        .catch((e) => console.error(e))
    }
  }, [tab, asset.id])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await assetApi.update(asset.id, {
        code: asset.code,
        name: asset.name,
        type: asset.type,
        buildingId: asset.buildingId,
        floorId: asset.floorId,
        roomId: asset.roomId,
        condition,
        status,
        inUseDate: asset.inUseDate,
        notes: asset.notes,
      })
      onUpdated()
      onClose()
    } catch (error: unknown) {
      notify(t(getErrorMessage(error)), 'error')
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
      await assetApi.remove(asset.id)
      onDeleted()
      onClose()
    } catch (error: unknown) {
      notify(t(getErrorMessage(error)), 'error')
    } finally {
      setDeleting(false)
      setConfirmDeleteOpen(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <ConfirmDialog
        open={confirmDeleteOpen}
        tone="danger"
        title={t('common.confirmDeleteTitle')}
        message={t('facilities.assets.detailModal.deleteConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        onConfirm={confirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
        loading={deleting}
      />
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
          <h2 className="text-[18px] font-semibold text-app">
            {t('facilities.assets.detailModal.title')}
          </h2>
          <div className="flex items-center gap-1">
            <PermissionGate permission={PERMISSIONS.ASSET_MANAGE}>
              <button
                onClick={handleDelete}
                className="flex h-8 w-8 items-center justify-center rounded-full text-danger hover:bg-danger/10 transition"
                title={t('facilities.assets.detailModal.deleteTitle')}
              >
                <Trash2 size={15} />
              </button>
            </PermissionGate>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-app-muted hover:bg-surface-muted hover:text-app-muted transition"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="flex px-5 border-b border-app-border bg-surface-muted shrink-0 gap-4">
          <button
            onClick={() => setTab('info')}
            className={`py-3 text-[13px] font-medium border-b-2 transition ${tab === 'info' ? 'border-app-border text-app' : 'border-transparent text-app-muted hover:text-app'}`}
          >
            {t('facilities.assets.detailModal.generalInfoTab')}
          </button>
          <button
            onClick={() => setTab('history')}
            className={`py-3 text-[13px] font-medium border-b-2 transition ${tab === 'history' ? 'border-app-border text-app' : 'border-transparent text-app-muted hover:text-app'}`}
          >
            {t('facilities.assets.detailModal.historyTab')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {tab === 'info' ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[13px] text-app-muted">
                    {t('facilities.assets.detailModal.code')}
                  </span>
                  <span className="text-[13px] font-semibold text-app">{asset.code}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[13px] text-app-muted">
                    {t('facilities.assets.detailModal.name')}
                  </span>
                  <span className="text-[13px] font-semibold text-app">{asset.name}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[13px] text-app-muted">
                    {t('facilities.assets.detailModal.location')}
                  </span>
                  <span className="text-[13px] font-semibold text-app">
                    {asset.buildingName
                      ? `${asset.buildingName} - ${asset.floorName} - ${asset.roomCode}`
                      : t('facilities.assets.detailModal.general')}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[13px] text-app-muted">
                    {t('facilities.assets.detailModal.inUseDate')}
                  </span>
                  <span className="text-[13px] font-semibold text-app">{asset.inUseDate}</span>
                </div>
              </div>

              <div className="h-px bg-surface-muted my-2" />

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-semibold text-app-muted">
                    {t('facilities.assets.detailModal.condition')}
                  </label>
                  <Dropdown
                    value={condition}
                    onChange={(v) => setCondition(v as AssetCondition)}
                    options={[
                      { value: 'good', label: t('facilities.assets.conditionMap.good') },
                      { value: 'damaged', label: t('facilities.assets.conditionMap.damaged') },
                      {
                        value: 'maintenance',
                        label: t('facilities.assets.conditionMap.maintenance'),
                      },
                    ]}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-semibold text-app-muted">
                    {t('facilities.assets.detailModal.status')}
                  </label>
                  <Dropdown
                    value={status}
                    onChange={(v) => setStatus(v as AssetStatus)}
                    options={[
                      { value: 'active', label: t('facilities.assets.statusMap.active') },
                      { value: 'inactive', label: t('facilities.assets.statusMap.inactive') },
                    ]}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              {history.length > 0 ? (
                history.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col gap-1 p-3 rounded-lg border border-app-border bg-surface-muted"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-[13px] font-semibold text-app">{m.description}</span>
                    </div>
                    <div className="flex justify-between text-[12px] text-app-muted mt-1">
                      <span>{formatDate(m.maintenanceDate)}</span>
                      <span>
                        {t('facilities.assets.detailModal.performedBy')}:{' '}
                        {m.performedBy || t('facilities.assets.detailModal.none')}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 text-[13px] text-app-muted italic">
                  {t('facilities.assets.detailModal.noHistory')}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-app-border bg-surface-muted px-5 py-4">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-[13px] font-medium text-app-muted hover:bg-surface-muted transition"
          >
            {t('facilities.assets.detailModal.cancel')}
          </button>
          <PermissionGate permission={PERMISSIONS.ASSET_MANAGE}>
            <button
              disabled={isSaving}
              onClick={handleSave}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition disabled:opacity-50"
            >
              {isSaving && <Loader2 size={14} className="animate-spin" />}
              {t('facilities.assets.detailModal.save')}
            </button>
          </PermissionGate>
        </div>
      </div>
    </div>
  )
}

// ─── Modal Chi Tiết Giường ───────────────────────────────────────────────────
function BedModal({
  bed,
  onClose,
  onUpdated,
}: {
  bed: ManagedBed
  onClose: () => void
  onUpdated: () => void
}) {
  const { notify } = useAppStore()
  const { t } = useTranslation()
  const [tab, setTab] = useState<'info' | 'history'>('info')
  const [bedStatus, setBedStatus] = useState(bed.status)
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await roomApi.updateBed(bed.roomId, bed.id, {
        status: bedStatus,
        studentId: bedStatus === 'occupied' ? bed.studentId : null,
      })
      onUpdated()
      onClose()
    } catch (error: unknown) {
      notify(t(getErrorMessage(error)), 'error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="shrink-0 flex items-center justify-between border-b border-app-border px-5 py-4">
          <div className="flex items-center gap-3">
            <h2 className="text-[18px] font-semibold text-app">
              {t('facilities.assets.bedModal.title')}: {bed.bedCode}
            </h2>
            <span
              className={`status-badge text-[13px] ${BED_STATUS_MAP(t)[bed.status]?.cls || ''}`}
            >
              {BED_STATUS_MAP(t)[bed.status]?.label || bed.status}
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-app-muted hover:bg-surface-muted hover:text-app-muted transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex px-5 border-b border-app-border bg-surface-muted shrink-0 gap-4">
          <button
            onClick={() => setTab('info')}
            className={`py-3 text-[13px] font-medium border-b-2 transition ${tab === 'info' ? 'border-app-border text-app' : 'border-transparent text-app-muted hover:text-app'}`}
          >
            {t('facilities.assets.detailModal.generalInfoTab')}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5">
          {tab === 'info' && (
            <>
              <div className="p-4 rounded-xl bg-surface-muted border border-app-border flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-app">
                  {t('facilities.assets.bedModal.locationAndType')}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-app-muted">
                      {t('facilities.assets.bedModal.roomBelong')}
                    </span>
                    <span className="text-[13px] font-semibold text-app">{bed.roomCode}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-app-muted">
                      {t('facilities.assets.bedModal.roomLocation')}
                    </span>
                    <span className="text-[13px] font-semibold text-app">
                      {bed.buildingName} - {bed.roomCode}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-app-muted">
                      {t('facilities.assets.bedModal.bedType')}
                    </span>
                    <span className="text-[13px] font-semibold text-app">
                      {bed.bedType === 'bunk'
                        ? t('facilities.assets.bunkBed')
                        : t('facilities.assets.singleBed')}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[13px] text-app-muted">
                      {t('facilities.assets.bedModal.specificLocation')}
                    </span>
                    <span className="text-[13px] font-semibold text-app">
                      {bed.bedType === 'bunk'
                        ? `(${t('facilities.assets.bedModal.level')} ${bed.bedLevel === 'top' ? t('facilities.assets.bedModal.levelTop') : t('facilities.assets.bedModal.levelBottom')})`
                        : ''}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-primary bg-primary/10 flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-primary">
                  {t('facilities.assets.bedModal.studentUsing')}
                </h3>
                {bed.studentName ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                        {bed.studentName.charAt(0)}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[13px] font-bold text-app">{bed.studentName}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <span className="text-[13px] text-app-muted italic">
                    {t('facilities.assets.bedModal.noStudent')}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5 w-1/2">
                <label className="text-[13px] font-semibold text-app-muted">
                  {t('facilities.assets.bedModal.updateStatus')}
                </label>
                <Dropdown
                  value={bedStatus}
                  onChange={(value) =>
                    setBedStatus(value as 'available' | 'occupied' | 'maintenance')
                  }
                  placement="top"
                  options={[
                    { value: 'available', label: t('facilities.assets.bedStatus.available') },
                    { value: 'occupied', label: t('facilities.assets.bedStatus.occupied') },
                    { value: 'maintenance', label: t('facilities.assets.bedStatus.maintenance') },
                  ]}
                />
              </div>
            </>
          )}
        </div>

        <div className="shrink-0 flex items-center justify-end border-t border-app-border bg-surface-muted px-5 py-4">
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-[13px] font-medium text-app-muted hover:bg-surface-muted transition"
            >
              {t('facilities.assets.detailModal.cancel')}
            </button>
            <PermissionGate permission={PERMISSIONS.ASSET_MANAGE}>
              <button
                disabled={isSaving}
                onClick={handleSave}
                className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition disabled:opacity-50"
              >
                {isSaving && <Loader2 size={14} className="animate-spin" />}
                {t('facilities.assets.detailModal.save')}
              </button>
            </PermissionGate>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Modal Khai Báo Tài Sản ───────────────────────────────────────────────────
function AddAssetModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [type, setType] = useState('Khác')
  const [buildingId, setBuildingId] = useState('')
  const [floorId, setFloorId] = useState('')
  const [roomId, setRoomId] = useState('')
  const [condition, setCondition] = useState<AssetCondition>('good')
  const [status] = useState<AssetStatus>('active')

  const [isSaving, setIsSaving] = useState(false)

  const { buildings } = useBuildings({ size: 100, status: 'active' })
  const { floors } = useFloors({ size: 100, buildingId, status: 'active' })
  const { rooms } = useRooms({ size: 10, buildingId, floorId })

  const handleSave = async () => {
    if (!code || !name) {
      return notify(t('facilities.assets.addModal.requiredFields'), 'error')
    }
    setIsSaving(true)
    try {
      await assetApi.create({
        code,
        name,
        type,
        buildingId: buildingId || null,
        floorId: floorId || null,
        roomId: roomId || null,
        condition,
        status,
        inUseDate: new Date().toISOString().split('T')[0],
      })
      onSuccess()
    } catch (error: unknown) {
      notify(t(getErrorMessage(error)), 'error')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4">
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-app-border px-5 py-4">
          <h2 className="text-[18px] font-semibold text-app">
            {t('facilities.assets.addModal.title')}
          </h2>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-app-muted hover:bg-surface-muted hover:text-app-muted transition"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5">
          {/* Thông tin cơ bản */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-app">
              {t('facilities.assets.addModal.basicInfo')}
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  {t('facilities.assets.addModal.code')} <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={t('facilities.assets.addModal.codePlaceholder')}
                  className="w-full rounded-xl border border-app-border px-3 py-2 text-[13px] text-app focus:border-app-border focus:outline-none focus:ring-1 focus:ring-app-border"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  {t('facilities.assets.addModal.name')} <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('facilities.assets.addModal.namePlaceholder')}
                  className="w-full rounded-xl border border-app-border px-3 py-2 text-[13px] text-app focus:border-app-border focus:outline-none focus:ring-1 focus:ring-app-border"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  {t('facilities.assets.addModal.type')}
                </label>
                <input
                  type="text"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  placeholder={t('facilities.assets.addModal.typePlaceholder')}
                  className="w-full rounded-xl border border-app-border px-3 py-2 text-[13px] text-app focus:border-app-border focus:outline-none focus:ring-1 focus:ring-app-border"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  {t('facilities.assets.detailModal.condition')}
                </label>
                <Dropdown
                  value={condition}
                  onChange={(v) => setCondition(v as AssetCondition)}
                  options={[
                    { value: 'good', label: t('facilities.assets.conditionMap.good') },
                    { value: 'damaged', label: t('facilities.assets.conditionMap.damaged') },
                    {
                      value: 'maintenance',
                      label: t('facilities.assets.conditionMap.maintenance'),
                    },
                  ]}
                />
              </div>
            </div>
          </div>

          <div className="h-px bg-surface-muted" />

          {/* Vị trí */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-app">
              {t('facilities.assets.addModal.location')}
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  {t('facilities.assets.addModal.building')}
                </label>
                <Dropdown
                  value={buildingId}
                  onChange={(val) => {
                    setBuildingId(val)
                    setFloorId('')
                    setRoomId('')
                  }}
                  placement="top"
                  options={[
                    { value: '', label: t('facilities.floors.addModal.buildingPlaceholder') },
                    ...buildings.map((b) => ({ value: b.id, label: b.name })),
                  ]}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  {t('facilities.assets.addModal.floor')}
                </label>
                <Dropdown
                  value={floorId}
                  onChange={(val) => {
                    setFloorId(val)
                    setRoomId('')
                  }}
                  placement="top"
                  options={[
                    { value: '', label: t('facilities.floors.addModal.floorPlaceholder') },
                    ...floors.map((f) => ({ value: f.id, label: f.name })),
                  ]}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-semibold text-app">
                  {t('facilities.assets.addModal.room')}
                </label>
                <Dropdown
                  value={roomId}
                  onChange={setRoomId}
                  placement="top"
                  options={[
                    { value: '', label: t('facilities.rooms.detailPanel.roomName') },
                    ...rooms.map((r) => ({ value: r.id, label: r.code })),
                  ]}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-app-border bg-surface-muted px-5 py-4">
          <button
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-[13px] font-medium text-app-muted hover:bg-surface-muted transition"
          >
            {t('facilities.assets.addModal.cancel')}
          </button>
          <button
            disabled={isSaving}
            onClick={handleSave}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition disabled:opacity-50"
          >
            {isSaving && <Loader2 size={14} className="animate-spin" />}
            {t('facilities.assets.addModal.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

type AssetAdvancedFilters = {
  building: string
  condition: 'all' | AssetCondition
  status: 'all' | AssetStatus
}

export function AssetsPage() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<'all' | 'beds'>('all')
  const [search, setSearch] = useState('')
  const [buildingFilter, setBuildingFilter] = useState('all')
  const [conditionFilter, setConditionFilter] = useState<'all' | AssetCondition>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | AssetStatus>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(PAGE_SIZE)
  const [assetSort, setAssetSort] = useState<DataTableSort>(null)

  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState<AssetRecord | null>(null)
  const [selectedBed, setSelectedBed] = useState<ManagedBed | null>(null)

  const { assets, totalElements, isLoading, reload } = useAssets({
    page: currentPage - 1,
    size: pageSize,
    keyword: search,
    buildingId: buildingFilter === 'all' ? '' : buildingFilter,
    condition: conditionFilter === 'all' ? undefined : conditionFilter,
    status: statusFilter === 'all' ? undefined : statusFilter,
    sortBy: assetSort?.key,
    sortDirection: assetSort?.order,
  })

  useReportExportSource('facility-assets', (page) =>
    assetApi.getAll({
      keyword: search,
      buildingId: buildingFilter === 'all' ? '' : buildingFilter,
      condition: conditionFilter === 'all' ? undefined : conditionFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
      sortBy: assetSort?.key,
      sortDirection: assetSort?.order,
      page,
      size: 100,
    }),
  )

  // Lấy dữ liệu phòng để trích xuất giường
  const { rooms, reload: reloadRooms } = useRooms({
    size: 10,
    keyword: search,
    buildingId: buildingFilter === 'all' ? '' : buildingFilter,
  })

  const { buildings } = useBuildings({ size: 100, status: 'active' })

  const allBeds = rooms.flatMap((room) =>
    room.beds.map((bed): ManagedBed => ({
      ...bed,
      bedCode: `${room.code}-${bed.code}`,
      roomId: room.id,
      buildingName: room.buildingName,
      roomCode: room.code,
      bedType: room.hasBunkBeds ? 'bunk' : 'single',
      bedLevel: room.hasBunkBeds ? (parseInt(bed.code) % 2 === 0 ? 'top' : 'bottom') : 'none',
    })),
  )

  useReportExportSource('facility-beds', async (page) => {
    const response = await roomApi.getAll({
      page,
      size: 100,
      keyword: search,
      buildingId: buildingFilter === 'all' ? '' : buildingFilter,
    })
    return {
      ...response,
      content: response.content.flatMap((room) =>
        room.beds.map((bed): ManagedBed => ({
          ...bed,
          bedCode: `${room.code}-${bed.code}`,
          roomId: room.id,
          buildingName: room.buildingName,
          roomCode: room.code,
          bedType: room.hasBunkBeds ? 'bunk' : 'single',
          bedLevel: room.hasBunkBeds ? (parseInt(bed.code) % 2 === 0 ? 'top' : 'bottom') : 'none',
        })),
      ),
    }
  })

  const finalTotalElements = activeTab === 'all' ? totalElements : allBeds.length
  const safePage = Math.min(currentPage, Math.max(1, Math.ceil(finalTotalElements / pageSize)))

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(isLoading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden text-[13px]">
        <SkeletonPageHeader title={t('facilities.assets.title')} actions={['w-28', 'w-36']} />
        <div className="border-app-border flex shrink-0 gap-5 border-b py-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-28" />
        </div>
        <SkeletonTablePanel toolbar columns={8} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 !pb-0">
        <h1 className="text-app text-[22px] font-semibold">{t('facilities.assets.title')}</h1>
        <div className="flex flex-wrap justify-end gap-2">
          <PermissionGate permission={PERMISSIONS.ASSET_MANAGE}>
            <ExportButton
              variant="secondary"
              tableId={activeTab === 'beds' ? 'facility-beds' : 'facility-assets'}
            >
              <span className="flex items-center gap-2">
                <Download size={16} /> {t('facilities.floors.export')}
              </span>
            </ExportButton>
          </PermissionGate>
          <PermissionGate permission={PERMISSIONS.ASSET_MANAGE}>
            <Button onClick={() => setIsAddModalOpen(true)}>
              <span className="flex items-center gap-2">
                <Plus size={16} /> {t('facilities.assets.declare')}
              </span>
            </Button>
          </PermissionGate>
        </div>
      </header>

      <div className="border-app-border flex shrink-0 border-b">
        <div className="flex gap-5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('all')
              setCurrentPage(1)
            }}
            className={`${activeTab === 'all' ? 'border-primary text-primary' : 'border-transparent text-app-muted'} border-b-2 px-1 py-2.5 font-semibold transition`}
          >
            {t('facilities.assets.tabs.allAssets')}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('beds')
              setCurrentPage(1)
            }}
            className={`${activeTab === 'beds' ? 'border-primary text-primary' : 'border-transparent text-app-muted'} border-b-2 px-1 py-2.5 font-semibold transition`}
          >
            {t('facilities.assets.tabs.bedManagement')}
          </button>
        </div>
      </div>

      <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <SearchToolbar<AssetAdvancedFilters>
          className="border-app-border shrink-0 border-b p-3"
          keyword={search}
          onSearch={(value) => {
            setSearch(value)
            setCurrentPage(1)
          }}
          placeholder={t('facilities.assets.searchPlaceholder')}
          filters={{ building: buildingFilter, condition: conditionFilter, status: statusFilter }}
          defaultFilters={{ building: 'all', condition: 'all', status: 'all' }}
          onApply={(next) => {
            setBuildingFilter(next.building)
            setConditionFilter(next.condition)
            setStatusFilter(next.status)
            setCurrentPage(1)
          }}
          activeChips={[
            ...(buildingFilter !== 'all'
              ? [
                  {
                    key: 'building' as const,
                    label: buildings.find((b) => b.id === buildingFilter)?.name ?? buildingFilter,
                  },
                ]
              : []),
            ...(activeTab === 'all' && conditionFilter !== 'all'
              ? [
                  {
                    key: 'condition' as const,
                    label: t(`facilities.assets.conditionMap.${conditionFilter}`),
                  },
                ]
              : []),
            ...(activeTab === 'all' && statusFilter !== 'all'
              ? [
                  {
                    key: 'status' as const,
                    label: t(`facilities.assets.statusMap.${statusFilter}`),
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
              {activeTab === 'all' && (
                <>
                  <SearchSelect
                    label={t('searchToolbar.fields.condition')}
                    value={draft.condition}
                    onChange={(value) => setField('condition', value as 'all' | AssetCondition)}
                    options={[
                      { value: 'all', label: t('facilities.assets.filters.allConditions') },
                      ...(['good', 'maintenance', 'damaged'] as const).map((value) => ({
                        value,
                        label: t(`facilities.assets.conditionMap.${value}`),
                      })),
                    ]}
                  />
                  <SearchSelect
                    label={t('searchToolbar.fields.status')}
                    value={draft.status}
                    onChange={(value) => setField('status', value as 'all' | AssetStatus)}
                    options={[
                      { value: 'all', label: t('facilities.assets.filters.allStatuses') },
                      ...(['active', 'inactive'] as const).map((value) => ({
                        value,
                        label: t(`facilities.assets.statusMap.${value}`),
                      })),
                    ]}
                  />
                </>
              )}
            </>
          )}
        />
        {activeTab === 'all' && (
          <AssetTable
            assets={assets}
            isLoading={isLoading}
            conditionMap={CONDITION_MAP(t)}
            statusMap={STATUS_MAP(t)}
            onSelect={setSelectedAsset}
            currentPage={safePage}
            pageSize={pageSize}
            totalItems={totalElements}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            sort={assetSort}
            onSortChange={(nextSort) => {
              setAssetSort(nextSort)
              setCurrentPage(1)
            }}
          />
        )}
        {activeTab === 'beds' && (
          <BedTable
            beds={allBeds}
            statusMap={BED_STATUS_MAP(t)}
            onSelect={setSelectedBed}
            currentPage={safePage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        )}{' '}
      </section>

      {isAddModalOpen && (
        <AddAssetModal
          onClose={() => setIsAddModalOpen(false)}
          onSuccess={() => {
            setIsAddModalOpen(false)
            reload()
          }}
        />
      )}
      {selectedAsset && (
        <AssetModal
          asset={selectedAsset}
          onClose={() => setSelectedAsset(null)}
          onUpdated={() => reload()}
          onDeleted={() => {
            setSelectedAsset(null)
            reload()
          }}
        />
      )}
      {selectedBed && (
        <BedModal
          bed={selectedBed}
          onClose={() => setSelectedBed(null)}
          onUpdated={() => reloadRooms()}
        />
      )}
    </div>
  )
}
