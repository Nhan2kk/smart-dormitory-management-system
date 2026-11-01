import { X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import type { DataTableColumn } from '../../../common/types'
import type { RoomDeletability } from '../api/room.api'

export type RoomDeletionBlockedRow = RoomDeletability & { roomCode: string }

type Props = {
  rows: RoomDeletionBlockedRow[]
  onClose: () => void
}

export function RoomDeletionBlockedDialog({ rows, onClose }: Props) {
  const { t } = useTranslation()
  const [pageSize, setPageSize] = useState(10)
  const columns: DataTableColumn<RoomDeletionBlockedRow>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      width: 60,
      align: 'center',
      cellClassName: 'align-top',
      render: (_row, index) => index + 1,
    },
    {
      key: 'roomCode',
      header: t('facilities.rooms.addModal.roomCode'),
      width: 140,
      mobileRole: 'title',
      cellClassName: 'align-top',
      render: (row) => (
        <span className="text-primary break-all whitespace-normal font-semibold">
          {row.roomCode}
        </span>
      ),
    },
    {
      key: 'reasons',
      header: t('roomDeletion.reasons'),
      mobileSpan: 2,
      render: (row) =>
        row.code === 'ROOM_NOT_FOUND' ? (
          <p className="text-app-muted whitespace-normal">{t('roomDeletion.notFound')}</p>
        ) : (
          <p className="whitespace-normal">
            {row.usages.some((usage) => usage.code === 'REGISTRATIONS' && usage.count > 0)
              ? t('roomDeletion.hasRegistrations')
              : t('roomDeletion.inUse')}
          </p>
        ),
    },
  ]

  return (
    <DetailDialog title={t('roomDeletion.reasons')} onClose={onClose}>
      <section className="border-app-border bg-surface text-app flex h-[75dvh] max-h-[calc(100dvh-2rem)] w-full max-w-5xl min-h-0 flex-col overflow-hidden rounded-xl border text-sm shadow-xl">
        <header className="border-app-border flex shrink-0 items-start justify-between gap-4 border-b px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{t('roomDeletion.reasons')}</h2>
            <p className="text-app-muted mt-1 text-sm">
              {t('roomDeletion.blockedSummary', { count: rows.length })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted hover:bg-surface-muted grid h-8 w-8 shrink-0 place-items-center rounded-full"
          >
            <X size={20} />
          </button>
        </header>
        <div className="app-scrollbar flex min-h-0 flex-1 flex-col overflow-auto md:overflow-hidden">
          <DataTable
            rows={rows}
            columns={columns}
            getRowKey={(row) => row.roomId}
            columnTools={false}
            reportExport={false}
            pagination={{
              pageSize,
              onPageSizeChange: setPageSize,
              pageSizeOptions: [10, 20, 50, 100],
            }}
            className="[&_table]:w-full [&_table]:table-fixed [&_table]:text-sm"
          />
        </div>
      </section>
    </DetailDialog>
  )
}
