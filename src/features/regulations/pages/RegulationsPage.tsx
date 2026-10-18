import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
import { MultiFileUpload } from '../../../common/components/MultiFileUpload/MultiFileUpload'
import { Bot, Folder, FolderPlus, Info, LoaderCircle, Plus, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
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
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type {
  PaginatedResponse,
  RegulationCategory,
  RegulationDocument,
  RegulationStatus,
} from '../../../common/types'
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
          onRefresh={refresh}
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
  onRefresh,
}: {
  categories: RegulationCategory[]
  document: RegulationDocument | null
  onClose: () => void
  onRefresh: () => Promise<void>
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
  const save = async () => {
    if (!title.trim() || !categoryId) {
      notify(t('regulations.messages.required'), 'error')
      return
    }
    setSaving(true)
    try {
      if (document) {
        await regulationApi.update(document.id, title, categoryId, status)
        notify(t('regulations.messages.updated'), 'success')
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
          <MultiFileUpload
            disabled={saving}
            accept=".pdf,.docx,.txt,.md"
            onUpload={async (files) => {
              if (!title.trim() || !categoryId)
                throw new Error('Vui lòng nhập tiêu đề và chọn danh mục')
              setSaving(true)
              try {
                const results = await regulationApi.uploadBatch(
                  files,
                  title,
                  categoryId,
                  status === 'PUBLISHED',
                )
                const errors = results.filter((result) => result.error)
                notify(
                  `Đã tải ${results.length - errors.length}/${results.length} tài liệu${errors.length ? '. Lỗi: ' + errors.map((result) => result.filename + ': ' + result.error).join('; ') : ''}`,
                  errors.length ? 'warning' : 'success',
                )
                if (results.some((result) => result.document?.status === 'FAILED'))
                  notify(t('regulations.messages.uploadedAiFailed'), 'warning')
                if (errors.length) {
                  await onRefresh()
                  return files.filter((_, index) => results[index].error)
                }
                await onSaved()
              } finally {
                setSaving(false)
              }
            }}
          />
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
          {document && (
            <Button disabled={saving} onClick={() => void save()}>
              {saving && <LoaderCircle className="mr-2 inline animate-spin" size={15} />}
              {t('common.save')}
            </Button>
          )}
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
