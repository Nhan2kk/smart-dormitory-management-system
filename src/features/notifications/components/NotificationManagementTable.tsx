import { Eye, Radio, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import type { Announcement, AnnouncementStatus, DataTableColumn } from '../../../common/types'

type NotificationManagementTableProps = {
  items: Announcement[]
  isLoading: boolean
  page: number
  pageSize: number
  totalItems: number
  workingId: string | null
  formatDate: (value: string | null) => string
  onView: (item: Announcement) => void
  onPublish: (id: string) => void
  onCancel: (id: string) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

const STATUS_CLASS: Record<AnnouncementStatus, string> = {
  DRAFT: 'bg-surface-muted text-app-muted',
  SCHEDULED: 'soft-warning',
  PUBLISHING: 'soft-primary',
  FAILED: 'soft-danger',
  PUBLISHED: 'soft-success',
  EXPIRED: 'bg-surface-muted text-app-muted',
  CANCELLED: 'soft-danger',
}

export function NotificationManagementTable({
  items,
  isLoading,
  page,
  pageSize,
  totalItems,
  workingId,
  formatDate,
  onView,
  onPublish,
  onCancel,
  onPageChange,
  onPageSizeChange,
}: NotificationManagementTableProps) {
  const { t } = useTranslation()
  const columns: DataTableColumn<Announcement>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      width: 64,
      align: 'center',
      dataColumn: 'index',
      render: (_item, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'code',
      header: t('adminNotifications.table.code'),
      minWidth: 120,
      cellClassName: 'text-app-muted font-mono',
      render: (item) => item.code,
    },
    {
      key: 'title',
      header: t('adminNotifications.table.title'),
      minWidth: 270,
      cellClassName: 'max-w-sm',
      render: (item) => (
        <>
          <p className="text-app truncate font-semibold">{item.title}</p>
          <p className="text-app-muted mt-0.5 line-clamp-1">{item.content}</p>
        </>
      ),
    },
    {
      key: 'audience',
      header: t('adminNotifications.table.audience'),
      minWidth: 170,
      render: (item) => (
        <>
          <p className="text-app font-medium">
            {t(`adminNotifications.audienceType.${item.audience.type}`)}
          </p>
          <p className="text-app-muted">
            {t('adminNotifications.recipientCount', { count: item.recipientCount })}
          </p>
        </>
      ),
    },
    {
      key: 'sendAt',
      header: t('adminNotifications.table.sendAt'),
      minWidth: 165,
      render: (item) => formatDate(item.publishedAt ?? item.scheduledAt),
    },
    {
      key: 'sender',
      header: t('adminNotifications.table.sender'),
      minWidth: 160,
      render: (item) => (
        <>
          <p className="text-app font-medium">{item.createdByName}</p>
          <p className="text-app-muted">{item.createdByRole}</p>
        </>
      ),
    },
    {
      key: 'status',
      header: t('adminNotifications.table.status'),
      minWidth: 140,
      align: 'center',
      dataColumn: 'status',
      render: (item) => (
        <span className={`${STATUS_CLASS[item.status]} status-badge`}>
          {t(`adminNotifications.announcementStatus.${item.status}`)}
        </span>
      ),
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('adminNotifications.table.actions'),
      minWidth: 130,
      align: 'center',
      render: (item) => (
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => onView(item)}
            title={t('adminNotifications.actions.view')}
            className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
          >
            <Eye size={15} />
          </button>
          {(item.status === 'DRAFT' || item.status === 'SCHEDULED' || item.status === 'FAILED') && (
            <>
              <PermissionGate permission={PERMISSIONS.NOTIFICATION_SEND}>
                <button
                  type="button"
                  disabled={workingId === item.id}
                  onClick={() => onPublish(item.id)}
                  title={t('adminNotifications.managementActions.publish')}
                  className="soft-success grid h-8 w-8 place-items-center rounded-lg disabled:opacity-50"
                >
                  <Radio size={15} />
                </button>
              </PermissionGate>
              {item.status !== 'FAILED' && (
                <button
                  type="button"
                  disabled={workingId === item.id}
                  onClick={() => onCancel(item.id)}
                  title={t('adminNotifications.managementActions.cancel')}
                  className="soft-danger grid h-8 w-8 place-items-center rounded-lg disabled:opacity-50"
                >
                  <XCircle size={15} />
                </button>
              )}
            </>
          )}
        </div>
      ),
    },
  ]

  return (
    <DataTable
      tableId="notifications.management"
      rows={items}
      columns={columns}
      getRowKey={(item) => item.id}
      isLoading={isLoading}
      loadingContent={t('adminNotifications.loading')}
      emptyContent={t('adminNotifications.table.noResults')}
      minWidth={1120}
      pagination={{
        currentPage: page,
        pageSize,
        totalItems,
        onPageChange,
        onPageSizeChange,
      }}
    />
  )
}
