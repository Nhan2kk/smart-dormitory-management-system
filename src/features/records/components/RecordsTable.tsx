import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, ResidencyRecordResponse } from '../../../common/types'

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
}

export function RecordsTable({
  records,
  isLoading,
  selectedId,
  locale,
  currentPage,
  pageSize,
  totalItems,
  onSelect,
  onPageChange,
  onPageSizeChange,
}: RecordsTableProps) {
  const { t } = useTranslation()
  const formatDate = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(value))
      : '—'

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
      header: t('records.table.id'),
      minWidth: 160,
      cellClassName: 'font-semibold text-app',
      render: (record) => record.code,
    },
    {
      key: 'student',
      header: t('records.table.student'),
      minWidth: 150,
      render: (record) => record.studentCode ?? record.studentId,
    },
    {
      key: 'type',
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
      header: t('records.table.location'),
      minWidth: 210,
      render: (record) => (
        <>
          <p className="text-app font-medium">
            {record.roomCode ?? '—'} · {record.buildingName ?? '—'}
          </p>
          <p className="text-app-muted mt-0.5">{record.bedCode ?? '—'}</p>
        </>
      ),
    },
    {
      key: 'effectiveDate',
      header: t('records.table.effectiveDate'),
      minWidth: 170,
      render: (record) => formatDate(record.effectiveDate),
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('records.table.actions'),
      width: 88,
      align: 'center',
      render: (record) => (
        <button
          type="button"
          title={t('common.view')}
          aria-label={t('common.view')}
          onClick={(event) => {
            event.stopPropagation()
            onSelect(record)
          }}
          className="text-app-muted interactive-muted mx-auto grid h-8 w-8 place-items-center rounded-lg"
        >
          <Eye size={15} />
        </button>
      ),
    },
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
