import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import type { DataTableColumn, DataTableSort, ResidencyRecordResponse } from '../../../common/types'
import { formatDate as formatDay, formatDateTime } from '../../../common/utils/date'

const TYPE_CLASS = {
  new: 'soft-primary',
  room_transfer: 'soft-warning',
  checkout: 'soft-danger',
} as const

type RecordsTableProps = {
  records: ResidencyRecordResponse[]
  isLoading: boolean
  selectedId?: string
  locale: string
  currentPage: number
  pageSize: number
  totalItems: number
  onSelect: (record: ResidencyRecordResponse) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
}

export function RecordsTable({
  records,
  isLoading,
  selectedId,
  currentPage,
  pageSize,
  totalItems,
  onSelect,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
}: RecordsTableProps) {
  const { t } = useTranslation()
  const formatDate = (value: string | null) => (value ? formatDateTime(new Date(value)) : '—')

  const columns: DataTableColumn<ResidencyRecordResponse>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      width: 64,
      align: 'center',
      dataColumn: 'index',
      render: (_record, index) => (currentPage - 1) * pageSize + index + 1,
    },
    {
      key: 'id',
      sortKey: 'id',
      header: t('records.table.id'),
      minWidth: 160,
      cellClassName: 'font-semibold text-app',
      render: (record) => record.code,
    },
    {
      key: 'student',
      sortKey: 'student',
      header: t('records.table.student'),
      minWidth: 180,
      render: (record) => (
        <>
          <p className="text-sidebar-tone font-medium">{record.studentCode ?? record.studentId}</p>
          <p className="text-app-muted mt-0.5 truncate">{record.studentName ?? '—'}</p>
        </>
      ),
    },
    {
      key: 'type',
      sortKey: 'type',
      header: t('records.table.type'),
      minWidth: 150,
      align: 'center',
      dataColumn: 'status',
      render: (record) => (
        <span className={`${TYPE_CLASS[record.recordType]} status-badge`}>
          {t(`records.type.${record.recordType}`)}
        </span>
      ),
    },
    {
      key: 'location',
      sortKey: 'location',
      header: t('records.table.location'),
      minWidth: 210,
      render: (record) => (
        <>
          <p className="text-app font-medium">
            {record.roomCode ?? '—'} · {record.buildingName ?? '—'}
          </p>
          <p className="text-app-muted mt-0.5">
            {record.bedCode ? t('records.table.bed', { code: record.bedCode }) : '—'}
          </p>
        </>
      ),
    },
    {
      key: 'effectiveDate',
      sortKey: 'effectiveDate',
      header: t('records.table.effectiveDate'),
      minWidth: 170,
      align: 'center',
      render: (record) => formatDate(record.effectiveDate),
    },
    {
      key: 'expectedEndDate',
      sortKey: 'expectedEndDate',
      header: t('records.table.expectedEnd'),
      minWidth: 150,
      align: 'center',
      render: (record) =>
        record.expectedEndDate ? (
          <>
            <p className="text-app font-medium">{formatDay(new Date(record.expectedEndDate))}</p>
            {(record.pricingPeriod || record.stayStartDate) && (
              <p className="text-app-muted mt-0.5">
                {t(`records.table.periods.${record.pricingPeriod ?? 'term'}`)}
              </p>
            )}
          </>
        ) : (
          '—'
        ),
      exportValue: (record) =>
        record.expectedEndDate ? formatDay(new Date(record.expectedEndDate)) : '',
    },
    createActionsColumn<ResidencyRecordResponse>({
      header: t('records.table.actions'),
      getActions: (record) => [
        { key: 'view', label: t('common.view'), icon: Eye, onClick: () => onSelect(record) },
      ],
    }),
  ]

  return (
    <DataTable
      tableId="records.list"
      rows={records}
      columns={columns}
      getRowKey={(record) => record.id}
      isLoading={isLoading}
      emptyContent={t('records.table.empty')}
      minWidth={900}
      onRowClick={onSelect}
      isRowSelected={(record) => selectedId === record.id}
      features={{ sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange } }}
      pagination={{
        currentPage,
        pageSize,
        totalItems,
        onPageChange,
        onPageSizeChange,
      }}
    />
  )
}
