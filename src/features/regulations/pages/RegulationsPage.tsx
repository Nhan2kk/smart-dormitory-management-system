import {
  Bot,
  CheckCircle2,
  Download,
  FileText,
  Folder,
  FolderPlus,
  Info,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button, ConfirmDialog, Pagination, PermissionGate } from '../../../common/components'
import { LoadingOverlay } from '../../../common/components/LoadingOverlay'
import { PERMISSIONS } from '../../../common/constants'
import type {
  PaginatedResponse,
  RegulationCategory,
  RegulationDocument,
  RegulationStatus,
} from '../../../common/types'
import { regulationApi } from '../api/regulation.api'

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
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [data, setData] = useState(EMPTY_PAGE)
  const [categories, setCategories] = useState<RegulationCategory[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [keyword, setKeyword] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [status, setStatus] = useState<RegulationStatus | ''>('')
  const [loading, setLoading] = useState(true)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [editing, setEditing] = useState<RegulationDocument | null>(null)
  const [deleting, setDeleting] = useState<RegulationDocument | null>(null)
  const [categoryOpen, setCategoryOpen] = useState(false)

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
        }),
      )
    } catch (error) {
      setData(EMPTY_PAGE)
      notify(error instanceof Error ? error.message : t('regulations.messages.loadError'), 'error')
    } finally {
      setLoading(false)
    }
  }, [categoryId, keyword, notify, page, pageSize, status, t])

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

  return (
    <section className="flex min-h-full flex-col gap-4">
      <header className="shrink-0 justify-between h-14 flex items-center">
        <h1 className="text-app text-[22px] font-semibold">{t('regulations.title')}</h1>{' '}
        <PermissionGate permission={PERMISSIONS.REGULATION_MANAGE}>
          <Button onClick={() => setUploadOpen(true)} className="flex items-center gap-2">
            <Plus size={16} /> {t('regulations.actions.add')}
          </Button>
        </PermissionGate>
      </header>

      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="border-app-border bg-surface hidden min-h-0 rounded-xl border p-3 xl:block">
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
          <div className="app-scrollbar mt-1 max-h-[calc(100vh-250px)] overflow-y-auto">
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

        <div className="border-app-border bg-surface flex min-h-[520px] min-w-0 flex-col overflow-hidden rounded-xl border">
          <div className="border-app-border flex flex-wrap gap-2 border-b p-3">
            <label className="focus-group bg-surface flex min-w-[220px] flex-1 items-center rounded-lg px-3">
              <Search size={16} className="text-app-muted" />
              <input
                value={keyword}
                onChange={(event) => {
                  setKeyword(event.target.value)
                  setPage(1)
                }}
                placeholder={t('regulations.filters.search')}
                className="text-app w-full bg-transparent px-2 py-2 outline-none"
              />
            </label>
            <select
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value)
                setPage(1)
              }}
              className="focus-token border-app-border bg-surface-muted text-app min-w-44 rounded-lg border px-3 py-2 outline-none xl:hidden"
            >
              <option value="">{t('regulations.categories.all')}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as RegulationStatus | '')
                setPage(1)
              }}
              className="focus-token border-app-border bg-surface-muted text-app min-w-40 rounded-lg border px-3 py-2 outline-none"
            >
              <option value="">{t('regulations.filters.allStatuses')}</option>
              <option value="PUBLISHED">{t('regulations.status.PUBLISHED')}</option>
              <option value="HIDDEN">{t('regulations.status.HIDDEN')}</option>
              <option value="PROCESSING">{t('regulations.status.PROCESSING')}</option>
              <option value="FAILED">{t('regulations.status.FAILED')}</option>
            </select>
          </div>

          <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[920px] table-fixed border-collapse">
              <colgroup>
                <col className="w-14" />
                <col />
                <col className="w-44" />
                <col className="w-28" />
                <col className="w-32" />
                <col className="w-32" />
              </colgroup>
              <thead className="bg-surface-muted text-app sticky top-0 z-10">
                <tr>
                  {['index', 'title', 'category', 'updated', 'status', 'actions'].map((key) => (
                    <th
                      key={key}
                      className="border-app-border border-b px-3 py-3 text-center font-semibold"
                    >
                      {t(`regulations.table.${key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6} className="p-0">
                      <LoadingOverlay title={t('regulations.loading')} />
                    </td>
                  </tr>
                ) : data.content.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="h-64 text-center">
                      <FileText className="text-app-muted mx-auto mb-3" size={34} />
                      <p className="text-app font-semibold">{t('regulations.empty.title')}</p>
                      <p className="text-app-muted mt-1">{t('regulations.empty.description')}</p>
                    </td>
                  </tr>
                ) : (
                  data.content.map((document, index) => (
                    <tr key={document.id} className="hover:bg-secondary/10">
                      <td
                        data-column="index"
                        className="border-app-border border-b px-3 py-3 text-center"
                      >
                        {(page - 1) * pageSize + index + 1}
                      </td>
                      <td className="border-app-border border-b px-3 py-3">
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
                      </td>
                      <td className="border-app-border border-b px-3 py-3 text-center">
                        <span className="soft-primary inline-flex rounded-full px-3 py-1">
                          {document.categoryName}
                        </span>
                      </td>
                      <td className="border-app-border border-b px-3 py-3 text-center">
                        {new Intl.DateTimeFormat(i18n.resolvedLanguage, {
                          dateStyle: 'short',
                        }).format(new Date(document.updatedAt))}
                      </td>
                      <td
                        data-column="status"
                        className="border-app-border border-b px-3 py-3 text-center"
                      >
                        <StatusBadge
                          status={document.status}
                          label={t(`regulations.status.${document.status}`)}
                          error={document.aiError}
                        />
                      </td>
                      <td className="border-app-border border-b px-3 py-3">
                        <div className="flex justify-center gap-1">
                          <IconButton
                            label={t('regulations.actions.download')}
                            href={document.fileUrl}
                          >
                            <Download size={16} />
                          </IconButton>
                          <PermissionGate permission={PERMISSIONS.REGULATION_MANAGE}>
                            <IconButton
                              label={t('regulations.actions.edit')}
                              onClick={() => setEditing(document)}
                            >
                              <Pencil size={16} />
                            </IconButton>
                          </PermissionGate>
                          <PermissionGate permission={PERMISSIONS.REGULATION_MANAGE}>
                            <IconButton
                              danger
                              label={t('regulations.actions.delete')}
                              onClick={() => setDeleting(document)}
                            >
                              <Trash2 size={16} />
                            </IconButton>
                          </PermissionGate>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-app-border border-t p-3">
            <Pagination
              currentPage={page}
              totalItems={data.totalElements}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
          <div className="soft-primary mx-3 mb-3 flex gap-3 rounded-xl p-3">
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
  const inputRef = useRef<HTMLInputElement>(null)
  const [title, setTitle] = useState(document?.title ?? '')
  const [categoryId, setCategoryId] = useState(document?.categoryId ?? categories[0]?.id ?? '')
  const [status, setStatus] = useState<RegulationStatus>(
    document?.status === 'HIDDEN' ? 'HIDDEN' : 'PUBLISHED',
  )
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const save = async () => {
    if (!title.trim() || !categoryId || (!document && !file)) {
      notify(t('regulations.messages.required'), 'error')
      return
    }
    setSaving(true)
    try {
      if (document) await regulationApi.update(document.id, title, categoryId, status)
      if (document) {
        await regulationApi.update(document.id, title, categoryId, status)
        notify(t('regulations.messages.updated'), 'success')
      } else {
        const uploaded = await regulationApi.upload(
          file!,
          title,
          categoryId,
          status === 'PUBLISHED',
        )
        notify(
          t(
            uploaded.status === 'FAILED'
              ? 'regulations.messages.uploadedAiFailed'
              : 'regulations.messages.uploaded',
          ),
          uploaded.status === 'FAILED' ? 'warning' : 'success',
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
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="border-app-border bg-surface-muted hover:border-primary flex w-full flex-col items-center rounded-xl border border-dashed p-6"
          >
            <UploadCloud className="text-primary mb-2" size={30} />
            <span className="text-app font-semibold">
              {file?.name ?? t('regulations.modal.chooseFile')}
            </span>
            <span className="text-app-muted mt-1">
              {file ? formatBytes(file.size) : t('regulations.modal.fileHint')}
            </span>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              hidden
              onChange={(event) => {
                const selected = event.target.files?.[0] ?? null
                setFile(selected)
                if (selected && !title) setTitle(selected.name.replace(/\.[^.]+$/, ''))
              }}
            />
          </button>
        )}
        <Field label={t('regulations.modal.title')}>
          <input
            value={title}
            maxLength={255}
            onChange={(e) => setTitle(e.target.value)}
            className="focus-token border-app-border bg-surface-muted text-app w-full rounded-lg border px-3 py-2.5 outline-none"
          />
        </Field>
        <Field label={t('regulations.modal.category')}>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="focus-token border-app-border bg-surface-muted text-app w-full rounded-lg border px-3 py-2.5 outline-none"
          >
            <option value="">{t('regulations.modal.selectCategory')}</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('regulations.modal.status')}>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as RegulationStatus)}
            className="focus-token border-app-border bg-surface-muted text-app w-full rounded-lg border px-3 py-2.5 outline-none"
          >
            <option value="PUBLISHED">{t('regulations.status.PUBLISHED')}</option>
            <option value="HIDDEN">{t('regulations.status.HIDDEN')}</option>
          </select>
        </Field>
        {!document && (
          <div className="soft-primary flex gap-2 rounded-lg p-3">
            <Info size={17} className="shrink-0" />
            <p>{t('regulations.modal.processingHint')}</p>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button disabled={saving} onClick={() => void save()}>
            {saving && <LoaderCircle className="mr-2 inline animate-spin" size={15} />}
            {t('common.save')}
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
          className="focus-token border-app-border bg-surface-muted text-app w-full rounded-lg border px-3 py-2.5 outline-none"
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
    <div
      className="mobile-overlay fixed inset-0 z-[70] grid place-items-center p-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        className="border-app-border bg-surface w-full max-w-lg rounded-xl border p-5 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-app text-[18px] font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-app-muted interactive-muted rounded-lg p-2"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-app mb-1.5 block font-medium">{label}</span>
      {children}
    </label>
  )
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
