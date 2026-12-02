import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { DataTable } from '../../../common/components'
import { DetailDialog } from '../../../common/components/DetailDialog'
import type {
  Announcement,
  AnnouncementRecipient,
  DataTableColumn,
  DataTableSort,
} from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { localizeSystemText } from '../../../common/utils/system-text'
import { announcementApi } from '../api/notification.api'

type AnnouncementRecipientsDialogProps = {
  announcement: Announcement
  formatDate: (value: string | null) => string
  onClose: () => void
}

/** Danh sách người nhận của một thông báo chung: mã, họ tên, vai trò, đã đọc / đã xác nhận. */
export function AnnouncementRecipientsDialog({
  announcement,
  formatDate,
  onClose,
}: AnnouncementRecipientsDialogProps) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [rows, setRows] = useState<AnnouncementRecipient[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    announcementApi
      .getRecipients(announcement.id, page - 1, pageSize, sortQuery(sort))
      .then((response) => {
        if (!active) return
        setRows(response.content)
        setTotalItems(response.totalElements)
      })
      .catch((caught: unknown) => {
        if (!active) return
        notify(
          caught instanceof Error
            ? localizeSystemText(caught.message, t)
            : t('common.unknownError'),
          'error',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [announcement.id, notify, page, pageSize, sort, t])

  // Chưa gửi thì đây là người "sẽ nhận": không có cột đã đọc.
  const delivered = rows.some((row) => row.delivered)

  const columns: DataTableColumn<AnnouncementRecipient>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      width: 64,
      align: 'center',
      dataColumn: 'index',
      render: (_row, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'code',
      sortKey: 'code',
      header: t('adminNotifications.recipients.code'),
      minWidth: 130,
      render: (row) => <span className="text-sidebar-tone font-medium">{row.code}</span>,
    },
    {
      key: 'name',
      sortKey: 'name',
      header: t('adminNotifications.recipients.name'),
      minWidth: 200,
      render: (row) => row.fullName ?? '—',
    },
    {
      key: 'role',
      sortKey: 'role',
      header: t('adminNotifications.recipients.role'),
      minWidth: 120,
      render: (row) => (row.role ? t(`adminNotifications.recipients.roles.${row.role}`) : '—'),
    },
    {
      key: 'status',
      sortKey: 'status',
      header: t('adminNotifications.recipients.status'),
      minWidth: 140,
      align: 'center',
      dataColumn: 'status',
      render: (row) => {
        const state = !row.delivered
          ? 'planned'
          : row.acknowledgedAt
            ? 'acknowledged'
            : row.readAt
              ? 'read'
              : 'unread'
        const tone = {
          planned: 'bg-surface-muted text-app-muted',
          acknowledged: 'soft-success',
          read: 'soft-primary',
          unread: 'soft-warning',
        }[state]
        return (
          <span className={`${tone} status-badge`}>
            {t(`adminNotifications.recipients.states.${state}`)}
          </span>
        )
      },
    },
    ...(delivered
      ? [
          {
            key: 'readAt',
            sortKey: 'readAt',
            header: t('adminNotifications.recipients.readAt'),
            minWidth: 150,
            align: 'center' as const,
            render: (row: AnnouncementRecipient) => formatDate(row.readAt),
          },
        ]
      : []),
  ]

  return (
    // Mở chồng lên popup chi tiết (z-[70]) nên phải nằm lớp cao hơn.
    <DetailDialog
      title={t('adminNotifications.recipients.title')}
      onClose={onClose}
      layerClassName="z-[80]"
    >
      <div className="border-app-border bg-surface flex h-[80vh] w-full max-w-4xl min-h-0 flex-col overflow-hidden rounded-xl border text-[13px] shadow-xl">
        <div className="border-app-border flex shrink-0 items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-app text-[18px] font-semibold">
              {t('adminNotifications.recipients.title')}
            </h2>
            <p className="text-app-muted mt-0.5 truncate">
              {announcement.code} · {announcement.title}
            </p>
            {!loading && !delivered && rows.length > 0 && (
              <p className="text-app-muted mt-1">
                {t('adminNotifications.recipients.plannedHint')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="text-app-muted hover:bg-surface-muted grid h-8 w-8 shrink-0 place-items-center rounded-full"
          >
            <X size={16} />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <DataTable
            rows={rows}
            columns={columns}
            getRowKey={(row) => row.userId}
            isLoading={loading}
            emptyContent={t('adminNotifications.recipients.empty')}
            columnTools={false}
            features={{
              sorting: {
                enabled: true,
                mode: 'server',
                value: sort,
                onChange: (next) => {
                  setLoading(true)
                  setSort(next)
                  setPage(1)
                },
              },
            }}
            pagination={{
              currentPage: page,
              pageSize,
              totalItems,
              onPageChange: (value) => {
                setLoading(true)
                setPage(value)
              },
              onPageSizeChange: (value) => {
                setLoading(true)
                setPageSize(value)
                setPage(1)
              },
            }}
          />
        </div>
      </div>
    </DetailDialog>
  )
}
