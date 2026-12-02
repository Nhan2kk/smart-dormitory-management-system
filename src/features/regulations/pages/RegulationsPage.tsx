import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import {
  Bot,
  FileText,
  Folder,
  FolderPlus,
  Info,
  LoaderCircle,
  Plus,
  Upload,
  X,
} from 'lucide-react'
import { Modal as AppModal } from '../../../common/components/Modal'
import { Dropdown } from '../../../common/components/Dropdown'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  Button,
  ConfirmDialog,
  PageSkeleton,
  PermissionGate,
  SearchSelect,
  SearchToolbar,
  Skeleton,
  SkeletonPageHeader,
  SkeletonTablePanel,
  RefreshButton,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type {
  DataTableSort,
  PaginatedResponse,
  RegulationCategory,
  RegulationDocument,
  RegulationStatus,
} from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { regulationApi } from '../api/regulation.api'
import { RegulationsTable } from '../components/RegulationsTable'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

const EMPTY_PAGE: PaginatedResponse<RegulationDocument> = {
  content: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
}

export function RegulationsPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [data, setData] = useState(EMPTY_PAGE)
  const [categories, setCategories] = useState<RegulationCategory[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [keyword, setKeyword] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState<RegulationStatus | ''>('')
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [editing, setEditing] = useState<RegulationDocument | null>(null)
  const [deleting, setDeleting] = useState<RegulationDocument | null>(null)
  const [categoryOpen, setCategoryOpen] = useState(false)

  useReportExportSource('regulations.list', (page) =>
    regulationApi.list({ page, size: 100, keyword, categoryId, status }),
  )

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await regulationApi.categories())
    } catch (error) {
      notify(error instanceof Error ? error.message : t('regulations.messages.loadError'), 'error')
    }
  }, [notify, t])

  const loadDocuments = useCallback(async () => {
    setLoading(true)
    try {
      setData(
        await regulationApi.list({
          page: page - 1,
          size: pageSize,
          keyword: keyword.trim(),
          categoryId,
          status,
          ...sortQuery(sort),
        }),
      )
    } catch (error) {
      setData(EMPTY_PAGE)
      notify(error instanceof Error ? error.message : t('regulations.messages.loadError'), 'error')
    } finally {
      setLoading(false)
    }
  }, [categoryId, keyword, notify, page, pageSize, sort, status, t])

  useEffect(() => {
    const timer = window.setTimeout(() => void loadCategories(), 0)
    return () => window.clearTimeout(timer)
  }, [loadCategories])
  useEffect(() => {
    const timer = window.setTimeout(() => void loadDocuments(), 250)
    return () => window.clearTimeout(timer)
  }, [loadDocuments])

  const refresh = async () => {
    await Promise.all([loadDocuments(), loadCategories()])
  }

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-4">
        <SkeletonPageHeader
          title={t('regulations.title')}
          actions={['w-32', 'w-28']}
          className="h-14"
        />
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
          <div className="border-app-border bg-surface hidden min-h-0 flex-col gap-2 rounded-xl border p-3 xl:flex">
            <Skeleton className="mb-2 h-4 w-32" />
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-lg" />
            ))}
          </div>
          <SkeletonTablePanel toolbar columns={7} />
        </div>
      </PageSkeleton>
    )

  return (
    <section className="flex h-full min-h-0 flex-col gap-4">
      <header className="shrink-0 justify-between h-14 flex items-center">
        <h1 className="text-app text-[22px] font-semibold">{t('regulations.title')}</h1>{' '}
        <div className="flex items-center gap-2">
          <PermissionGate permission={PERMISSIONS.REGULATION_MANAGE}>
            <Button onClick={() => setUploadOpen(true)} className="flex items-center gap-2">
              <Plus size={16} /> {t('regulations.actions.add')}
            </Button>
          </PermissionGate>
          <ExportButton tableId="regulations.list" disabled={loading} />
          <RefreshButton
            onClick={() => void Promise.all([loadCategories(), loadDocuments()])}
            loading={loading}
          />
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="border-app-border bg-surface hidden min-h-0 flex-col rounded-xl border p-3 xl:flex">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-app text-[14px] font-semibold">
              {t('regulations.categories.title')}
            </h2>
            <PermissionGate permission={PERMISSIONS.REGULATION_MANAGE}>
              <button
                type="button"
                onClick={() => setCategoryOpen(true)}
                title={t('regulations.categories.add')}
                className="text-primary interactive-muted rounded-lg p-1.5"
              >
                <FolderPlus size={17} />
              </button>
            </PermissionGate>
          </div>
          <CategoryButton
            active={!categoryId}
            label={t('regulations.categories.all')}
            count={categories.reduce((sum, item) => sum + item.documentCount, 0)}
            onClick={() => {
              setCategoryId('')
              setPage(1)
            }}
          />
          <div className="app-scrollbar mt-1 min-h-0 flex-1 overflow-y-auto">
            {categories.map((category) => (
              <CategoryButton
                key={category.id}
                active={categoryId === category.id}
                label={category.name}
                count={category.documentCount}
                onClick={() => {
                  setCategoryId(category.id)
                  setPage(1)
                }}
              />
            ))}
          </div>
        </aside>

        <div className="border-app-border bg-surface flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border">
          <SearchToolbar<{ categoryId: string; status: RegulationStatus | '' }>
            inline
            className="border-app-border shrink-0 border-b p-3"
            keyword={keyword}
            onSearch={(value) => {
              setKeyword(value)
              setPage(1)
            }}
            placeholder={t('regulations.filters.search')}
            filters={{ categoryId, status }}
            defaultFilters={{ categoryId: '', status: '' }}
            onApply={(next) => {
              setCategoryId(next.categoryId)
              setStatus(next.status)
              setPage(1)
            }}
            activeChips={[
              ...(categoryId
                ? [
                    {
                      key: 'categoryId' as const,
                      label: categories.find((item) => item.id === categoryId)?.name ?? categoryId,
                    },
                  ]
                : []),
              ...(status
                ? [{ key: 'status' as const, label: t(`regulations.status.${status}`) }]
                : []),
            ]}
            renderFields={(draft, setField) => (
              <>
                <SearchSelect
                  label={t('searchToolbar.fields.category')}
                  value={draft.categoryId}
                  onChange={(value) => setField('categoryId', value)}
                  options={[
                    { value: '', label: t('regulations.categories.all') },
                    ...categories.map((category) => ({ value: category.id, label: category.name })),
                  ]}
                />
                <SearchSelect
                  label={t('searchToolbar.fields.status')}
                  value={draft.status}
                  onChange={(value) => setField('status', value as RegulationStatus | '')}
                  options={[
                    { value: '', label: t('regulations.filters.allStatuses') },
                    ...(['PUBLISHED', 'HIDDEN', 'PROCESSING', 'FAILED'] as const).map((value) => ({
                      value,
                      label: t(`regulations.status.${value}`),
                    })),
                  ]}
                />
              </>
            )}
          />

          <RegulationsTable
            documents={data.content}
            loading={loading}
            page={page}
            pageSize={pageSize}
            totalItems={data.totalElements}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            sort={sort}
            onSortChange={(next) => {
              setSort(next)
              setPage(1)
            }}
            onEdit={setEditing}
            onDelete={setDeleting}
          />
          <div className="soft-primary mx-3 mb-3 flex shrink-0 gap-3 rounded-xl p-3">
            <Bot className="shrink-0" size={20} />
            <div>
              <p className="text-app font-semibold">{t('regulations.aiInfo.title')}</p>
              <p className="text-app-muted mt-1">{t('regulations.aiInfo.description')}</p>
            </div>
          </div>
        </div>
      </div>

      {(uploadOpen || editing) && (
        <DocumentModal
          categories={categories}
          document={editing}
          onClose={() => {
            setUploadOpen(false)
            setEditing(null)
          }}
          onSaved={async () => {
            setUploadOpen(false)
            setEditing(null)
            await refresh()
          }}
        />
      )}
      {categoryOpen && (
        <CategoryModal
          onClose={() => setCategoryOpen(false)}
          onSaved={async () => {
            setCategoryOpen(false)
            await loadCategories()
          }}
        />
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        tone="danger"
        title={t('regulations.delete.title')}
        message={t('regulations.delete.message', { title: deleting?.title })}
        confirmLabel={t('regulations.actions.delete')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return
          try {
            await regulationApi.remove(deleting.id)
            notify(t('regulations.messages.deleted'), 'success')
            setDeleting(null)
            await refresh()
          } catch (error) {
            notify(
              error instanceof Error ? error.message : t('regulations.messages.saveError'),
              'error',
            )
          }
        }}
      />
    </section>
  )
}

function CategoryButton({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean
  label: string
  count: number
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left ${active ? 'bg-secondary/20 text-primary' : 'text-app interactive-muted'}`}
    >
      <Folder size={17} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
      <span className="text-app-muted">{count}</span>
    </button>
  )
}

function DocumentModal({
  categories,
  document,
  onClose,
  onSaved,
}: {
  categories: RegulationCategory[]
  document: RegulationDocument | null
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [title, setTitle] = useState(document?.title ?? '')
  const [categoryId, setCategoryId] = useState(document?.categoryId ?? categories[0]?.id ?? '')
  const [status, setStatus] = useState<RegulationStatus>(
    document?.status === 'HIDDEN' ? 'HIDDEN' : 'PUBLISHED',
  )
  const [saving, setSaving] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const pickFile = (picked: File | undefined) => {
    if (!picked || saving) return
    const error = validateRegulationFile(picked)
    if (error) {
      notify(t(error), 'error')
      return
    }
    setFile(picked)
    // Gợi ý tiêu đề từ tên tệp khi BQL chưa nhập tiêu đề.
    if (!title.trim()) setTitle(picked.name.replace(/\.[^.]+$/, ''))
  }
  const save = async () => {
    if (!title.trim() || !categoryId) {
      notify(t('regulations.messages.required'), 'error')
      return
    }
    if (!document && !file) {
      notify(t('regulations.modal.fileRequired'), 'error')
      return
    }
    setSaving(true)
    try {
      if (document) {
        await regulationApi.update(document.id, title, categoryId, status)
        notify(t('regulations.messages.updated'), 'success')
      } else if (file) {
        const created = await regulationApi.upload(
          file,
          title.trim(),
          categoryId,
          status === 'PUBLISHED',
        )
        notify(
          t(
            created.status === 'FAILED'
              ? 'regulations.messages.uploadedAiFailed'
              : 'regulations.messages.uploaded',
          ),
          created.status === 'FAILED' ? 'warning' : 'success',
        )
      }
      await onSaved()
    } catch (error) {
      notify(error instanceof Error ? error.message : t('regulations.messages.saveError'), 'error')
    } finally {
      setSaving(false)
    }
  }
  return (
    <Modal
      title={t(document ? 'regulations.modal.editTitle' : 'regulations.modal.addTitle')}
      onClose={onClose}
    >
      <div className="space-y-4">
        {!document && (
          <SingleFilePicker
            file={file}
            disabled={saving}
            onPick={pickFile}
            onClear={() => setFile(null)}
          />
        )}
        <Field label={t('regulations.modal.title')}>
          <input
            value={title}
            maxLength={255}
            onChange={(e) => setTitle(e.target.value)}
            className="focus-token border-app-border bg-surface-muted text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 outline-none"
          />
        </Field>
        <Field as="div" label={t('regulations.modal.category')}>
          <Dropdown
            value={categoryId}
            onChange={setCategoryId}
            placeholder={t('regulations.modal.selectCategory')}
            options={categories.map((item) => ({ value: item.id, label: item.name }))}
          />
        </Field>
        <Field as="div" label={t('regulations.modal.status')}>
          <Dropdown
            value={status}
            onChange={(value) => setStatus(value as RegulationStatus)}
            options={[
              { value: 'PUBLISHED', label: t('regulations.status.PUBLISHED') },
              { value: 'HIDDEN', label: t('regulations.status.HIDDEN') },
            ]}
          />
        </Field>
        {!document && (
          <div className="soft-primary flex gap-2 rounded-lg p-3">
            <Info size={17} className="shrink-0" />
            <p>{t('regulations.modal.processingHint')}</p>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            disabled={saving || (!document && !file)}
            onClick={() => void save()}
            className="flex items-center gap-2"
          >
            {saving ? (
              <LoaderCircle className="animate-spin" size={15} />
            ) : (
              !document && <Upload size={15} />
            )}
            {document
              ? t('common.save')
              : t(saving ? 'regulations.modal.uploading' : 'regulations.modal.upload')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

function CategoryModal({
  onClose,
  onSaved,
}: {
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  return (
    <Modal title={t('regulations.categories.add')} onClose={onClose}>
      <Field label={t('regulations.categories.name')}>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="focus-token border-app-border bg-surface-muted text-app w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 outline-none"
        />
      </Field>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          disabled={!name.trim() || saving}
          onClick={async () => {
            setSaving(true)
            try {
              await regulationApi.createCategory(name)
              notify(t('regulations.messages.categoryCreated'), 'success')
              await onSaved()
            } catch (error) {
              notify(
                error instanceof Error ? error.message : t('regulations.messages.saveError'),
                'error',
              )
            } finally {
              setSaving(false)
            }
          }}
        >
          {t('common.save')}
        </Button>
      </div>
    </Modal>
  )
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: React.ReactNode
  onClose: () => void
}) {
  return (
    <AppModal title={title} onClose={onClose} size="md" layerClassName="z-[70]">
      {children}
    </AppModal>
  )
}

const REGULATION_FILE_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md']
const REGULATION_FILE_MAX_BYTES = 10 * 1024 * 1024

function validateRegulationFile(file: File): string | null {
  const name = file.name.toLowerCase()
  if (!REGULATION_FILE_EXTENSIONS.some((extension) => name.endsWith(extension)))
    return 'regulations.modal.invalidType'
  if (file.size > REGULATION_FILE_MAX_BYTES) return 'regulations.modal.tooLarge'
  return null
}

function formatFileSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(2)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function SingleFilePicker({
  file,
  disabled,
  onPick,
  onClear,
}: {
  file: File | null
  disabled: boolean
  onPick: (file: File | undefined) => void
  onClear: () => void
}) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={REGULATION_FILE_EXTENSIONS.join(',')}
      disabled={disabled}
      aria-label={t('regulations.modal.chooseFile')}
      className="sr-only"
      onChange={(event) => {
        onPick(event.target.files?.[0])
        event.target.value = ''
      }}
    />
  )

  if (file)
    return (
      <div className="border-app-border bg-surface-muted flex items-center gap-3 rounded-lg border p-3">
        <span className="soft-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
          <FileText size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-app truncate font-medium" title={file.name}>
            {file.name}
          </p>
          <p className="text-app-muted text-sm">{formatFileSize(file.size)}</p>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="text-primary interactive-muted rounded-md px-2 py-1 text-sm font-medium disabled:opacity-50"
        >
          {t('regulations.modal.changeFile')}
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={onClear}
          aria-label={t('regulations.modal.removeFile')}
          title={t('regulations.modal.removeFile')}
          className="text-app-muted interactive-muted rounded-md p-1.5 disabled:opacity-50"
        >
          <X size={16} />
        </button>
        {input}
      </div>
    )

  return (
    <label
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${dragging ? 'border-primary bg-secondary/10' : 'border-app-border hover:border-primary'} ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        onPick(event.dataTransfer.files[0])
      }}
    >
      <span className="soft-primary flex size-11 items-center justify-center rounded-full">
        <Upload size={20} />
      </span>
      <span className="text-app font-medium">{t('regulations.modal.chooseFile')}</span>
      <span className="text-app-muted text-sm">{t('regulations.modal.fileHint')}</span>
      {input}
    </label>
  )
}

function Field({
  label,
  children,
  as: Tag = 'label',
}: {
  label: string
  children: React.ReactNode
  /** Dùng 'div' khi bên trong là Dropdown (nút bấm), tránh label kích hoạt nút ngoài ý muốn. */
  as?: 'label' | 'div'
}) {
  return (
    <Tag className="block">
      <span className="text-app mb-1.5 block font-medium">{label}</span>
      {children}
    </Tag>
  )
}
