import { CheckCircle2, Download, FileText, LoaderCircle, Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable, PermissionGate } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type { DataTableColumn, RegulationDocument, RegulationStatus } from '../../../common/types'
import { formatBytes } from '../utils'

type RegulationsTableProps = {
  documents: RegulationDocument[]
  loading: boolean
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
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
  onEdit,
  onDelete,
}: RegulationsTableProps) {
  const { t, i18n } = useTranslation()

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
      header: t('regulations.table.title'),
      width: 320,
      mobileRole: 'title',
      render: (document) => (
        <>
          <a
            href={document.fileUrl}
            target="_blank"
            rel="noreferrer"
            className="text-app font-semibold hover:underline"
          >
            {document.title}
          </a>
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
      header: t('regulations.table.updated'),
      align: 'center',
      width: 120,
      sortValue: (document) => new Date(document.updatedAt),
      render: (document) =>
        new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: 'short' }).format(
          new Date(document.updatedAt),
        ),
    },
    {
      key: 'status',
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
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('regulations.table.actions'),
      align: 'center',
      width: 140,
      render: (document) => (
        <div className="flex justify-center gap-1">
          <IconButton label={t('regulations.actions.download')} href={document.fileUrl}>
            <Download size={16} />
          </IconButton>
          <PermissionGate permission={PERMISSIONS.REGULATION_MANAGE}>
            <IconButton label={t('regulations.actions.edit')} onClick={() => onEdit(document)}>
              <Pencil size={16} />
            </IconButton>
          </PermissionGate>
          <PermissionGate permission={PERMISSIONS.REGULATION_MANAGE}>
            <IconButton
              danger
              label={t('regulations.actions.delete')}
              onClick={() => onDelete(document)}
            >
              <Trash2 size={16} />
            </IconButton>
          </PermissionGate>
        </div>
      ),
    },
  ]

  return (
    <DataTable
      tableId="regulations.list"
      rows={documents}
      columns={columns}
      getRowKey={(document) => document.id}
      isLoading={loading}
      loadingContent={t('regulations.loading')}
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
    <span
      title={error ?? undefined}
      className={`status-badge inline-flex items-center gap-1.5 ${tone}`}
    >
      {status === 'PROCESSING' ? (
        <LoaderCircle size={13} className="animate-spin" />
      ) : status === 'PUBLISHED' ? (
        <CheckCircle2 size={13} />
      ) : null}
      {label}
    </span>
  )
}

function IconButton({
  children,
  label,
  onClick,
  href,
  danger = false,
}: {
  children: React.ReactNode
  label: string
  onClick?: () => void
  href?: string
  danger?: boolean
}) {
  const className = `${danger ? 'text-danger' : 'text-primary'} interactive-muted rounded-lg p-2`
  if (href)
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        title={label}
        aria-label={label}
        className={className}
      >
        {children}
      </a>
    )
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} className={className}>
      {children}
    </button>
  )
}
