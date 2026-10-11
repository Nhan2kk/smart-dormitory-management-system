import { Activity, AlertTriangle, Download, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, createActionsColumn, DataTable, Dropdown } from '../../../common/components'
import { useDebounce } from '../../../common/hooks/useDebounce'
import type { DataTableColumn, DataTableSort, UtilityManagementRoom } from '../../../common/types'
import { utilityApi, type UtilityFilterPayload } from '../api/utility.api'
import { RoomTelemetryDetailModal } from './RoomTelemetryDetailModal'

type UtilityRoomTableProps = {
  /** Tòa nhà / tháng / năm đang chọn ở đầu trang. */
  filter: UtilityFilterPayload
  /** Tăng lên để tải lại trang hiện tại (nút làm mới, số đo IoT mới). */
  reloadKey: number
  locale: string
}

/** Bảng phòng: phân trang, tìm kiếm, lọc trạng thái và sắp xếp theo cột đều xử lý phía server. */
export function UtilityRoomTable({ filter, reloadKey, locale }: UtilityRoomTableProps) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [keyword, setKeyword] = useState('')
  const debouncedKeyword = useDebounce(keyword.trim(), 300)
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState<DataTableSort>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [rows, setRows] = useState<UtilityManagementRoom[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)
  const [selectedRoomForDetail, setSelectedRoomForDetail] = useState<string | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)

  const query = useMemo(
    () => ({
      ...filter,
      keyword: debouncedKeyword || undefined,
      status: status === 'all' ? undefined : status,
    }),
    [filter, debouncedKeyword, status],
  )

  // Đổi bộ lọc thì quay về trang đầu.
  const queryKey = JSON.stringify(query)
  const [appliedQueryKey, setAppliedQueryKey] = useState(queryKey)
  if (appliedQueryKey !== queryKey) {
    setAppliedQueryKey(queryKey)
    setPage(1)
  }

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const result = await utilityApi.getRoomPage({
          ...query,
          page: page - 1,
          size: pageSize,
          sortBy: sort?.key,
          sortDir: sort?.order,
        })
        if (cancelled) return
        setRows(result.content)
        setTotalItems(result.totalElements)
      } catch {
        if (!cancelled) notify(t('common.unknownError'), 'error')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [query, page, pageSize, sort, reloadKey, notify, t])

  const totalCost = (room: UtilityManagementRoom) =>
    room.electricityCost == null || room.waterCost == null
      ? null
      : room.electricityCost + room.waterCost
  const isAnomaly = (room: UtilityManagementRoom) => room.status === 'anomaly' || room.hasAnomaly
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale])
  const currency = (value: number | null) =>
    value == null
      ? t('utilityTariff.unavailable')
      : `${number.format(value)} ${t('utilityManagement.currency')}`

  const columns: DataTableColumn<UtilityManagementRoom>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      render: (_row, index) => (page - 1) * pageSize + index + 1,
      dataColumn: 'index',
      width: 56,
      align: 'center',
    },
    {
      key: 'room',
      header: t('utilityManagement.table.room'),
      render: (room) => <strong className="text-app font-semibold">{room.room}</strong>,
      sortKey: 'room',
      minWidth: 90,
      align: 'center',
    },
    {
      key: 'building',
      header: t('utilityManagement.table.building'),
      render: (room) => t('utilityManagement.building', { name: room.building }),
      sortKey: 'building',
      minWidth: 100,
      align: 'center',
    },
    {
      key: 'occupants',
      header: t('utilityManagement.table.occupants'),
      render: (room) => room.occupants,
      sortKey: 'occupants',
      minWidth: 105,
      align: 'center',
    },
    {
      key: 'electricity',
      header: t('utilityManagement.table.electricity'),
      render: (room) => `${number.format(room?.electricityKwh ?? 0)} kWh`,
      sortKey: 'electricity',
      minWidth: 145,
      align: 'right',
    },
    {
      key: 'water',
      header: t('utilityManagement.table.water'),
      render: (room) => `${number.format(room?.waterM3 ?? 0)} m³`,
      sortKey: 'water',
      minWidth: 135,
      align: 'right',
    },
    {
      key: 'electricityCost',
      header: t('utilityManagement.table.electricityCost'),
      render: (room) => currency(room.electricityCost),
      sortKey: 'electricityCost',
      minWidth: 155,
      align: 'right',
    },
    {
      key: 'waterCost',
      header: t('utilityManagement.table.waterCost'),
      render: (room) => currency(room.waterCost),
      sortKey: 'waterCost',
      minWidth: 145,
      align: 'right',
    },
    {
      key: 'total',
      header: t('utilityManagement.table.total'),
      render: (room) => currency(totalCost(room)),
      sortKey: 'total',
      minWidth: 155,
      align: 'right',
    },
    {
      key: 'status',
      header: t('utilityManagement.table.status'),
      render: (room) => (
        <span
          className={`${isAnomaly(room) ? 'soft-danger' : 'soft-success'} status-badge inline-flex items-center gap-1`}
          title={room.anomalyDescription || undefined}
        >
          {isAnomaly(room) && <AlertTriangle size={12} />}
          {isAnomaly(room)
            ? t('utilityManagement.status.anomaly')
            : t('utilityManagement.status.normal')}
        </span>
      ),
      sortKey: 'status',
      dataColumn: 'status',
      minWidth: 125,
      align: 'center',
    },
    createActionsColumn<UtilityManagementRoom>({
      header: t('common.actions'),
      getActions: (room) => [
        {
          key: 'view',
          label: t('utilityManagement.viewIotTelemetry'),
          icon: Activity,
          onClick: () => {
            setSelectedRoomForDetail(room.room)
            setShowDetailModal(true)
          },
        },
      ],
    }),
  ]

  // Xuất toàn bộ phòng khớp bộ lọc hiện tại (không chỉ trang đang xem).
  const exportRows = async () => {
    let allRooms: UtilityManagementRoom[]
    try {
      allRooms = await utilityApi.getRooms(query)
    } catch {
      notify(t('common.unknownError'), 'error')
      return
    }
    const csv = [
      [
        t('utilityManagement.table.room'),
        t('utilityManagement.table.building'),
        t('utilityManagement.table.electricity'),
        t('utilityManagement.table.water'),
        t('utilityManagement.table.total'),
      ].join(','),
      ...allRooms.map((room) =>
        [room.room, room.building, room.electricityKwh, room.waterM3, totalCost(room) ?? ''].join(
          ',',
        ),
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
              }}
              options={[
                { value: 'all', label: t('utilityManagement.filters.allStatuses') },
                { value: 'normal', label: t('utilityManagement.status.normal') },
                { value: 'high', label: t('utilityManagement.status.high') },
              ]}
            />
          </div>
          <Button variant="secondary" onClick={() => void exportRows()}>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Download size={16} /> {t('utilityManagement.export')}
            </span>
          </Button>
        </div>
      </div>
      <DataTable
        tableId="utility-management.rooms"
        rows={rows}
        columns={columns}
        getRowKey={(room) => room.id}
        isLoading={loading}
        minWidth={1220}
        features={{
          sorting: {
            enabled: true,
            mode: 'server',
            value: sort,
            onChange: (next) => {
              setSort(next)
              setPage(1)
            },
          },
        }}
        pagination={{
          currentPage: page,
          pageSize,
          totalItems,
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
