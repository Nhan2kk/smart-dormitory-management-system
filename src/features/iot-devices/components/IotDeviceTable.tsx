import {
  AlertTriangle,
  Clock,
  Edit2,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  WifiOff,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, DataTable, Dropdown } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
import type { IotDevice } from '../../../common/types/iot-device.type'

interface IotDeviceTableProps {
  devices: IotDevice[]
  totalItems: number
  currentPage: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  keyword: string
  onKeywordChange: (val: string) => void
  building: string
  onBuildingChange: (val: string) => void
  status: string
  onStatusChange: (val: string) => void
  onRefresh: () => void
  onAdd: () => void
  onEdit: (device: IotDevice) => void
  onDelete: (device: IotDevice) => void
  onPing: (device: IotDevice) => void
  loading?: boolean
  locale?: string
}

export function IotDeviceTable({
  devices,
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  keyword,
  onKeywordChange,
  building,
  onBuildingChange,
  status,
  onStatusChange,
  onRefresh,
  onAdd,
  onEdit,
  onDelete,
  onPing,
  loading = false,
  locale = 'vi-VN',
}: IotDeviceTableProps) {
  const { t } = useTranslation()
  const [pingingDeviceId, setPingingDeviceId] = useState<string | null>(null)

  const handlePing = async (dev: IotDevice) => {
    setPingingDeviceId(dev.deviceId)
    try {
      await onPing(dev)
    } finally {
      setPingingDeviceId(null)
    }
  }

  const columns: DataTableColumn<IotDevice>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      render: (_row, index) => currentPage * pageSize + index + 1,
      width: 56,
      align: 'center',
    },
    {
      key: 'deviceId',
      header: t('iotDevices.table.deviceId'),
      render: (dev) => (
        <div>
          <div className="flex items-center gap-1.5 font-mono font-bold text-app">
            <span>{dev.deviceId}</span>
          </div>
          <span className="text-[11px] text-app-muted font-mono">
            {dev.firmwareVersion || 'v1.2.0'}
          </span>
        </div>
      ),
      minWidth: 140,
    },
    {
      key: 'name',
      header: t('iotDevices.table.name'),
      render: (dev) => (
        <div>
          <span className="font-semibold text-app block">{dev.name}</span>
          <span className="text-xs text-app-muted">
            {dev.type === 'ENERGY_WATER_METER' || dev.type === 'METER_HUB'
              ? 'Điện & Nước'
              : dev.type === 'ELECTRICITY_METER'
                ? 'Đo Điện PZEM'
                : 'Đo Nước Hall'}
          </span>
        </div>
      ),
      minWidth: 170,
    },
    {
      key: 'room',
      header: t('iotDevices.table.room'),
      render: (dev) => (
        <div>
          <span className="font-bold text-app font-mono block">{dev.roomCode || '---'}</span>
          <span className="text-xs text-app-muted">
            {dev.buildingCode ? t('utilityManagement.building', { name: dev.buildingCode }) : '---'}
            {dev.floor ? ` - T.${dev.floor}` : ''}
          </span>
        </div>
      ),
      minWidth: 110,
      align: 'center',
    },
    {
      key: 'network',
      header: t('iotDevices.table.network'),
      render: (dev) => (
        <div className="font-mono text-xs">
          <div className="text-app">{dev.ipAddress || '192.168.1.---'}</div>
          <div className="text-app-muted text-[11px]">{dev.macAddress || '24:6F:28:XX:YY:ZZ'}</div>
        </div>
      ),
      minWidth: 150,
    },
    {
      key: 'status',
      header: t('iotDevices.table.status'),
      render: (dev) => {
        if (dev.status === 'ONLINE') {
          return (
            <span className="soft-success status-badge inline-flex items-center gap-1.5 font-semibold text-xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span>{t('iotDevices.status.online')}</span>
            </span>
          )
        }
        if (dev.status === 'WARNING') {
          return (
            <span className="soft-warning status-badge inline-flex items-center gap-1.5 font-semibold text-xs">
              <AlertTriangle size={13} className="text-amber-500" />
              <span>{t('iotDevices.status.warning')}</span>
            </span>
          )
        }
        return (
          <span className="soft-danger status-badge inline-flex items-center gap-1.5 font-semibold text-xs">
            <WifiOff size={13} className="text-rose-500" />
            <span>{t('iotDevices.status.offline')}</span>
          </span>
        )
      },
      minWidth: 130,
      align: 'center',
    },
    {
      key: 'lastPing',
      header: t('iotDevices.table.lastPing'),
      render: (dev) => (
        <div className="text-xs flex items-center gap-1 text-app-muted">
          <Clock size={12} />
          <span>
            {dev.lastPingAt
              ? new Date(dev.lastPingAt).toLocaleTimeString(locale, {
                  hour: '2-digit',
                  minute: '2-digit',
                  day: '2-digit',
                  month: '2-digit',
                })
              : '---'}
          </span>
        </div>
      ),
      minWidth: 130,
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('common.actions'),
      render: (dev) => (
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => void handlePing(dev)}
            disabled={pingingDeviceId === dev.deviceId}
            className="soft-primary interactive-muted p-1.5 rounded-lg text-primary"
            title="Kiểm tra tín hiệu Ping"
          >
            <Radio
              size={15}
              className={pingingDeviceId === dev.deviceId ? 'animate-pulse text-amber-500' : ''}
            />
          </button>
          <button
            type="button"
            onClick={() => onEdit(dev)}
            className="interactive-muted p-1.5 rounded-lg text-app-muted hover:text-app"
            title="Chỉnh sửa thông số"
          >
            <Edit2 size={15} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(dev)}
            className="interactive-muted p-1.5 rounded-lg text-danger hover:bg-danger/10"
            title="Xóa thiết bị"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
      minWidth: 120,
      align: 'center',
    },
  ]

  return (
    <article className="border-app-border bg-surface flex min-h-80 flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="border-app-border flex shrink-0 flex-wrap items-center justify-between gap-2 border-b p-3">
        <h2 className="text-app text-sm font-semibold">{t('iotDevices.table.title')}</h2>
        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          {/* Search input */}
          <label className="focus-group border-app-border bg-surface flex min-w-52 max-w-sm flex-1 items-center rounded-lg border px-3">
            <Search className="text-app-muted shrink-0" size={16} />
            <input
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder={t('iotDevices.filters.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none text-xs"
            />
          </label>

          {/* Building dropdown */}
          <div className="min-w-36">
            <Dropdown
              value={building}
              onChange={onBuildingChange}
              options={[
                { value: 'all', label: t('utilityManagement.filters.allBuildings') },
                { value: 'A', label: 'Tòa A' },
                { value: 'B', label: 'Tòa B' },
                { value: 'C', label: 'Tòa C' },
                { value: 'D', label: 'Tòa D' },
              ]}
            />
          </div>

          {/* Status dropdown */}
          <div className="min-w-36">
            <Dropdown
              value={status}
              onChange={onStatusChange}
              options={[
                { value: 'all', label: t('utilityManagement.filters.allStatuses') },
                { value: 'ONLINE', label: t('iotDevices.status.online') },
                { value: 'OFFLINE', label: t('iotDevices.status.offline') },
                { value: 'WARNING', label: t('iotDevices.status.warning') },
              ]}
            />
          </div>

          {/* Refresh button */}
          <Button variant="secondary" onClick={onRefresh} disabled={loading} className="px-2.5">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </Button>

          {/* Add device button */}
          <Button
            variant="primary"
            onClick={onAdd}
            className="flex items-center gap-1.5 text-xs font-semibold"
          >
            <Plus size={15} />
            <span>{t('iotDevices.addDevice')}</span>
          </Button>
        </div>
      </div>

      <DataTable
        tableId="iot-devices.list"
        rows={devices}
        columns={columns}
        getRowKey={(dev) => dev.id}
        minWidth={980}
        pagination={{
          currentPage: currentPage + 1,
          pageSize,
          totalItems,
          onPageChange: (p) => onPageChange(p - 1),
          onPageSizeChange,
        }}
      />
    </article>
  )
}
