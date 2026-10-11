import { Eye, Radio, Users, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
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
  onRecipients: (item: Announcement) => void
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
  onRecipients,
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
      align: 'center',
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
    createActionsColumn<Announcement>({
      header: t('adminNotifications.table.actions'),
      getActions: (item) => {
        const pending =
          item.status === 'DRAFT' || item.status === 'SCHEDULED' || item.status === 'FAILED'
        return [
          {
            key: 'view',
            label: t('adminNotifications.actions.view'),
            icon: Eye,
            onClick: () => onView(item),
          },
          {
            key: 'recipients',
            label: t('adminNotifications.actions.recipients'),
            icon: Users,
            onClick: () => onRecipients(item),
          },
          {
            key: 'publish',
            label: t('adminNotifications.managementActions.publish'),
            icon: Radio,
            hidden: !pending,
            permission: PERMISSIONS.NOTIFICATION_SEND,
            disabled: workingId === item.id,
            onClick: () => onPublish(item.id),
          },
          {
            key: 'cancel',
            label: t('adminNotifications.managementActions.cancel'),
            icon: XCircle,
            tone: 'danger',
            hidden: !pending || item.status === 'FAILED',
            disabled: workingId === item.id,
            onClick: () => onCancel(item.id),
          },
        ]
      },
    }),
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
