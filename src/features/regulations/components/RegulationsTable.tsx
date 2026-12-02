import { downloadFile } from '../../../common/components/FilePreview/file-preview.utils'
import { useAppStore } from '../../../app/store'
import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { Download, FileText, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type {
  DataTableColumn,
  DataTableSort,
  RegulationDocument,
  RegulationStatus,
} from '../../../common/types'
import { formatBytes } from '../utils'
import { formatDate } from '../../../common/utils/date'

type RegulationsTableProps = {
  documents: RegulationDocument[]
  loading: boolean
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
  onEdit: (document: RegulationDocument) => void
  onDelete: (document: RegulationDocument) => void
}

export function RegulationsTable({
  documents,
  loading,
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
  onEdit,
  onDelete,
}: RegulationsTableProps) {
  const { t } = useTranslation()
  const { notify } = useAppStore()

  const columns: DataTableColumn<RegulationDocument>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('regulations.table.index'),
      align: 'center',
      render: (_document, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'title',
      sortKey: 'title',
      header: t('regulations.table.title'),
      width: 320,
      mobileRole: 'title',
      render: (document) => (
        <>
          <FilePreviewLink
            href={document.fileUrl}
            fileName={document.originalFilename}
            mimeType={document.contentType}
            className="text-app font-semibold hover:underline"
          >
            {document.title}
          </FilePreviewLink>
          <div className="text-app-muted mt-1 flex items-center gap-2 text-[13px]">
            <span className="max-w-48 truncate">{document.originalFilename}</span>
            <span>·</span>
            <span>{formatBytes(document.sizeBytes)}</span>
            <span>·</span>
            <span>
              {document.chunkCount} {t('regulations.chunks')}
            </span>
          </div>
        </>
      ),
    },
    {
      key: 'category',
      sortKey: 'category',
      header: t('regulations.table.category'),
      align: 'center',
      width: 176,
      sortValue: (document) => document.categoryName,
      render: (document) => (
        <span className="soft-primary inline-flex rounded-full px-3 py-1">
          {document.categoryName}
        </span>
      ),
    },
    {
      key: 'updated',
      sortKey: 'updated',
      header: t('regulations.table.updated'),
      align: 'center',
      width: 120,
      sortValue: (document) => new Date(document.updatedAt),
      render: (document) => formatDate(new Date(document.updatedAt)),
    },
    {
      key: 'status',
      sortKey: 'status',
      dataColumn: 'status',
      header: t('regulations.table.status'),
      align: 'center',
      width: 140,
      render: (document) => (
        <StatusBadge
          status={document.status}
          label={t(`regulations.status.${document.status}`)}
          error={document.aiError}
        />
      ),
    },
    createActionsColumn<RegulationDocument>({
      header: t('regulations.table.actions'),
      getActions: (document) => [
        {
          key: 'download',
          label: t('regulations.actions.download'),
          icon: Download,
          onClick: () => {
            void downloadFile(document.fileUrl, document.originalFilename).catch(() =>
              notify(t('filePreview.error'), 'error'),
            )
          },
        },
        {
          key: 'edit',
          label: t('regulations.actions.edit'),
          icon: Pencil,
          permission: PERMISSIONS.REGULATION_MANAGE,
          onClick: () => onEdit(document),
        },
        {
          key: 'delete',
          label: t('regulations.actions.delete'),
          icon: Trash2,
          tone: 'danger',
          permission: PERMISSIONS.REGULATION_MANAGE,
          onClick: () => onDelete(document),
        },
      ],
    }),
  ]

  return (
    <DataTable
      tableId="regulations.list"
      rows={documents}
      columns={columns}
      getRowKey={(document) => document.id}
      isLoading={loading}
      loadingContent={t('regulations.loading')}
      features={{ sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange } }}
      emptyContent={
        <>
          <FileText className="text-app-muted mx-auto mb-3" size={34} />
          <p className="text-app font-semibold">{t('regulations.empty.title')}</p>
          <p className="text-app-muted mt-1">{t('regulations.empty.description')}</p>
        </>
      }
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

function StatusBadge({
  status,
  label,
  error,
}: {
  status: RegulationStatus
  label: string
  error?: string | null
}) {
  const tone =
    status === 'PUBLISHED'
      ? 'soft-success'
      : status === 'FAILED'
        ? 'soft-danger'
        : status === 'PROCESSING'
          ? 'soft-warning'
          : 'bg-surface-muted text-app-muted'
  return (
    <span title={error ?? undefined} className={`status-badge ${tone}`}>
      {label}
    </span>
  )
}
