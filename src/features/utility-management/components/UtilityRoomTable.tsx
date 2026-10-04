import { Activity, AlertTriangle, Download, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, DataTable, Dropdown } from '../../../common/components'
import type { DataTableColumn, UtilityManagementRoom } from '../../../common/types'
import { RoomTelemetryDetailModal } from './RoomTelemetryDetailModal'

type UtilityRoomTableProps = {
  rooms: UtilityManagementRoom[]
  locale: string
}

export function UtilityRoomTable({ rooms, locale }: UtilityRoomTableProps) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selectedRoomForDetail, setSelectedRoomForDetail] = useState<string | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const normalizedKeyword = keyword.trim().toLocaleLowerCase(locale)
  const filteredRooms = rooms.filter(
    (room) =>
      (!normalizedKeyword ||
        room.room.toLocaleLowerCase(locale).includes(normalizedKeyword) ||
        room.building.toLocaleLowerCase(locale).includes(normalizedKeyword)) &&
      (status === 'all' || room.status === status),
  )
  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredRooms.length / pageSize)))
  const visibleRooms = filteredRooms.slice((safePage - 1) * pageSize, safePage * pageSize)
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const currency = (value: number | null) =>
    value == null
      ? t('utilityTariff.unavailable')
      : `${number.format(value)} ${t('utilityManagement.currency')}`

  const columns: DataTableColumn<UtilityManagementRoom>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      render: (_row, index) => (safePage - 1) * pageSize + index + 1,
      dataColumn: 'index',
      width: 56,
      align: 'center',
    },
    {
      key: 'room',
      header: t('utilityManagement.table.room'),
      render: (room) => <strong className="text-app font-semibold">{room.room}</strong>,
      minWidth: 90,
      align: 'center',
    },
    {
      key: 'building',
      header: t('utilityManagement.table.building'),
      render: (room) => t('utilityManagement.building', { name: room.building }),
      minWidth: 100,
      align: 'center',
    },
    {
      key: 'occupants',
      header: t('utilityManagement.table.occupants'),
      render: (room) => room.occupants,
      minWidth: 105,
      align: 'center',
    },
    {
      key: 'electricity',
      header: t('utilityManagement.table.electricity'),
      render: (room) => `${number.format(room?.electricityKwh ?? 0)} kWh`,
      minWidth: 145,
      align: 'right',
    },
    {
      key: 'water',
      header: t('utilityManagement.table.water'),
      render: (room) => `${number.format(room?.waterM3 ?? 0)} m³`,
      minWidth: 135,
      align: 'right',
    },
    {
      key: 'electricityCost',
      header: t('utilityManagement.table.electricityCost'),
      render: (room) => currency(room.electricityCost),
      minWidth: 155,
      align: 'right',
    },
    {
      key: 'waterCost',
      header: t('utilityManagement.table.waterCost'),
      render: (room) => currency(room.waterCost),
      minWidth: 145,
      align: 'right',
    },
    {
      key: 'total',
      header: t('utilityManagement.table.total'),
      render: (room) =>
        currency(
          room.electricityCost == null || room.waterCost == null
            ? null
            : room.electricityCost + room.waterCost,
        ),
      minWidth: 155,
      align: 'right',
    },
    {
      key: 'status',
      header: t('utilityManagement.table.status'),
      render: (room) => {
        const isAnomaly = room.status === 'anomaly' || room.hasAnomaly
        return (
          <span
            className={`${isAnomaly ? 'soft-danger' : 'soft-success'} status-badge inline-flex items-center gap-1`}
            title={room.anomalyDescription || undefined}
          >
            {isAnomaly && <AlertTriangle size={12} />}
            {isAnomaly
              ? t('utilityManagement.status.anomaly')
              : t('utilityManagement.status.normal')}
          </span>
        )
      },
      dataColumn: 'status',
      minWidth: 125,
      align: 'center',
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('common.actions'),
      render: (room) => (
        <button
          type="button"
          onClick={() => {
            setSelectedRoomForDetail(room.room)
            setShowDetailModal(true)
          }}
          className="soft-primary interactive-muted inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold"
          title="Xem chi tiết vi mạch cảm biến IoT"
        >
          <Activity size={14} />
          <span>{t('utilityManagement.viewIotTelemetry')}</span>
        </button>
      ),
      minWidth: 135,
      align: 'center',
    },
  ]

  const exportRows = () => {
    const csv = [
      [
        t('utilityManagement.table.room'),
        t('utilityManagement.table.building'),
        t('utilityManagement.table.electricity'),
        t('utilityManagement.table.water'),
        t('utilityManagement.table.total'),
      ].join(','),
      ...filteredRooms.map((room) =>
        [
          room.room,
          room.building,
          room.electricityKwh,
          room.waterM3,
          room.electricityCost == null || room.waterCost == null
            ? ''
            : room.electricityCost + room.waterCost,
        ].join(','),
      ),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'utility-management.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    notify(t('utilityManagement.messages.exported'), 'success')
  }

  return (
    <article className="border-app-border bg-surface flex min-h-80 flex-1 flex-col overflow-hidden rounded-xl border xl:min-h-0">
      <div className="border-app-border flex shrink-0 flex-wrap items-center justify-between gap-2 border-b p-3">
        <h2 className="text-app text-sm font-semibold">{t('utilityManagement.table.title')}</h2>
        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <label className="focus-group border-app-border bg-surface flex min-w-52 max-w-sm flex-1 items-center rounded-lg border px-3">
            <Search className="text-app-muted shrink-0" size={16} />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t('utilityManagement.filters.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          <div className="min-w-44">
            <Dropdown
              value={status}
              onChange={(value) => {
                setStatus(value)
                setPage(1)
              }}
              options={[
                { value: 'all', label: t('utilityManagement.filters.allStatuses') },
                { value: 'normal', label: t('utilityManagement.status.normal') },
                { value: 'high', label: t('utilityManagement.status.high') },
              ]}
            />
          </div>
          <Button variant="secondary" onClick={exportRows}>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Download size={16} /> {t('utilityManagement.export')}
            </span>
          </Button>
        </div>
      </div>
      <DataTable
        tableId="utility-management.rooms"
        rows={visibleRooms}
        columns={columns}
        getRowKey={(room) => room.id}
        minWidth={1220}
        pagination={{
          currentPage: safePage,
          pageSize,
          totalItems: filteredRooms.length,
          onPageChange: setPage,
          onPageSizeChange: (value) => {
            setPageSize(value)
            setPage(1)
          },
        }}
      />
      <RoomTelemetryDetailModal
        open={showDetailModal}
        roomCode={selectedRoomForDetail}
        onClose={() => {
          setShowDetailModal(false)
          setSelectedRoomForDetail(null)
        }}
        locale={locale}
      />
    </article>
  )
}
