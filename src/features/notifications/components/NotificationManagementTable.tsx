import { Eye, Pencil, Radio, Repeat, RotateCcw, Users, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants/permissions'
import type {
  Announcement,
  AnnouncementStatus,
  DataTableColumn,
  DataTableSort,
} from '../../../common/types'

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
  /** Mở màn soạn với nội dung của thông báo này điền sẵn (gửi thành thông báo mới). */
  onResend: (item: Announcement) => void
  /** Mở màn soạn để sửa thông báo chưa gửi (nháp / đã hẹn giờ). */
  onEdit: (item: Announcement) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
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
  onResend,
  onEdit,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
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
      sortKey: 'code',
      header: t('adminNotifications.table.code'),
      cellClassName: 'text-app-muted font-mono',
      render: (item) => item.code,
    },
    {
      key: 'title',
      sortKey: 'title',
      header: t('adminNotifications.table.title'),
      minWidth: 270,
      cellClassName: 'max-w-sm',
      render: (item) => (
        <>
          <p className="text-app flex items-center gap-1.5 font-semibold">
            <span className="truncate">{item.title}</span>
            {item.recurrence !== 'NONE' && item.recurrence && (
              <span
                title={t(`adminNotifications.recurrence.${item.recurrence}`)}
                className="bg-primary/10 text-primary inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
              >
                <Repeat size={11} /> {t(`adminNotifications.recurrence.${item.recurrence}`)}
              </span>
            )}
          </p>
          <p className="text-app-muted mt-0.5 line-clamp-1">{item.content}</p>
        </>
      ),
    },
    {
      key: 'audience',
      sortKey: 'audience',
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
      sortKey: 'sendAt',
      header: t('adminNotifications.table.sendAt'),
      align: 'center',
      minWidth: 165,
      render: (item) => formatDate(item.publishedAt ?? item.scheduledAt),
    },
    {
      key: 'sender',
      sortKey: 'sender',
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
      sortKey: 'status',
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
            key: 'edit',
            label: t('adminNotifications.managementActions.edit'),
            icon: Pencil,
            hidden: item.status !== 'DRAFT' && item.status !== 'SCHEDULED',
            permission: PERMISSIONS.NOTIFICATION_SEND,
            disabled: workingId === item.id,
            onClick: () => onEdit(item),
          },
          {
            key: 'resend',
            label: t('adminNotifications.managementActions.resend'),
            icon: RotateCcw,
            hidden: item.status === 'DRAFT' || item.status === 'SCHEDULED',
            permission: PERMISSIONS.NOTIFICATION_SEND,
            onClick: () => onResend(item),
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
      features={{ sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange } }}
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
