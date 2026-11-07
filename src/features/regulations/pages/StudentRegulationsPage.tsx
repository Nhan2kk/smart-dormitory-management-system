import './student-regulations.css'
import {
  ArrowUpDown,
  Download,
  Eye,
  Folder,
  FolderOpen,
  LayoutGrid,
  List,
  ScrollText,
  Search,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Dropdown, FilePreviewDialog, Skeleton } from '../../../common/components'
import { downloadFile } from '../../../common/components/FilePreview/file-preview.utils'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { useRemoteResource } from '../../../common/hooks/useRemoteResource'
import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import { formatDate } from '../../../common/utils/date'
import { readableRegulationTitle } from '../utils/regulation-title'
import {
  studentRegulationApi,
  type StudentRegulation,
  type StudentRegulationSort,
} from '../api/student-regulation.api'

const PAGE = 12
const SORTS: StudentRegulationSort[] = ['newest', 'oldest', 'title']
type ViewMode = 'grid' | 'list'

/**
 * Nội quy KTX cho sinh viên: cột danh mục (kèm số văn bản) bên trái, thanh tìm kiếm, sắp xếp và đổi
 * kiểu lưới/danh sách bên phải. Mỗi văn bản xem trước hoặc tải về với tên tệp gốc. Chỉ có văn bản đã công bố.
 */
export function StudentRegulationsPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [sort, setSort] = useState<StudentRegulationSort>('newest')
  const [view, setView] = useState<ViewMode>('grid')
  const [limit, setLimit] = useState(PAGE)
  const [previewing, setPreviewing] = useState<StudentRegulation | null>(null)
  const keyword = useDebounce(search.trim(), 300)

  const categories = useRemoteResource('student-regulation-categories', true, () =>
    studentRegulationApi.categories(),
  )
  const query = { size: limit, keyword, categoryId, sort }
  const documents = useRemoteResource(JSON.stringify(query), true, () =>
    studentRegulationApi.search(query),
  )
  const items = documents.data?.content ?? []
  const total = documents.data?.totalElements ?? 0
  const categoryList = [...(categories.data?.categories ?? [])].sort(
    (left, right) => left.displayOrder - right.displayOrder,
  )
  const activeCategory = categoryList.find((category) => category.id === categoryId)
  const filtering = Boolean(keyword || categoryId)

  const changeCategory = (value: string) => {
    setCategoryId(value)
    setLimit(PAGE)
  }

  const download = (item: StudentRegulation) => {
    if (!item.fileUrl) return
    void downloadFile(
      item.fileUrl,
      item.originalFilename || item.title,
      item.contentType || undefined,
    ).catch(() => notify(t('studentPortal.regulations.downloadError'), 'error'))
  }

  const categoryOptions = [
    {
      value: '',
      label: t('studentPortal.regulations.allDocuments'),
      count: categories.data?.total ?? null,
    },
    ...categoryList.map((category) => ({
      value: category.id,
      label: category.name,
      count: category.documentCount,
    })),
  ]

  return (
    <div className="student-reg">
      <StudentSectionHeader itemId="student-regulations" title={t('common.regulations')} />

      <div className="student-reg-layout">
        <aside className="student-reg-aside">
          <h2 className="text-app flex items-center gap-2.5 px-2 text-base font-bold">
            <FolderOpen size={20} className="text-primary" />
            {t('studentPortal.regulations.categories')}
          </h2>
          <nav
            className="flex flex-col gap-1"
            aria-label={t('studentPortal.regulations.categories')}
          >
            {!categories.settled
              ? [0, 1, 2].map((index) => (
                  <Skeleton key={index} className="h-10 w-full rounded-lg" />
                ))
              : categoryOptions.map((option) => (
                  <button
                    key={option.value || 'all'}
                    type="button"
                    aria-pressed={categoryId === option.value}
                    onClick={() => changeCategory(option.value)}
                    className={`student-reg-category ${categoryId === option.value ? 'is-active' : ''}`}
                  >
                    {categoryId === option.value ? (
                      <FolderOpen size={17} className="shrink-0" />
                    ) : (
                      <Folder size={17} className="text-app-muted shrink-0" />
                    )}
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    {option.count !== null && (
                      <span className="student-reg-count">{option.count}</span>
                    )}
                  </button>
                ))}
          </nav>
        </aside>

        <section className="flex min-w-0 flex-col gap-4">
          <div className="student-reg-toolbar">
            <label className="student-reg-search">
              <Search size={18} className="text-app-muted shrink-0" />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setLimit(PAGE)
                }}
                placeholder={t('studentPortal.regulations.search')}
                className="text-app min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label={t('common.close')}
                  onClick={() => setSearch('')}
                  className="text-app-muted interactive-muted grid h-7 w-7 place-items-center rounded-full"
                >
                  <X size={15} />
                </button>
              )}
            </label>
            {/* Màn nhỏ không có cột danh mục: chọn danh mục bằng hộp chọn. */}
            <Dropdown
              icon={FolderOpen}
              className="h-11 min-w-0 flex-1 basis-40 lg:hidden"
              value={categoryId}
              options={categoryOptions.map(({ value, label }) => ({ value, label }))}
              onChange={(value) => changeCategory(String(value))}
            />
            <Dropdown
              icon={ArrowUpDown}
              className="h-11 w-44 shrink-0"
              value={sort}
              options={SORTS.map((value) => ({
                value,
                label: t(`studentPortal.regulations.sorts.${value}`),
              }))}
              onChange={(value) => {
                setSort(value as StudentRegulationSort)
                setLimit(PAGE)
              }}
            />
            <div
              className="student-reg-views"
              role="group"
              aria-label={t('studentPortal.regulations.view')}
            >
              {(['grid', 'list'] as const).map((mode) => {
                const Icon = mode === 'grid' ? LayoutGrid : List
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={view === mode}
                    title={t(`studentPortal.regulations.views.${mode}`)}
                    aria-label={t(`studentPortal.regulations.views.${mode}`)}
                    onClick={() => setView(mode)}
                    className={`student-reg-view ${view === mode ? 'is-active' : ''}`}
                  >
                    <Icon size={17} />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-app text-lg font-bold">
              {activeCategory?.name ?? t('studentPortal.regulations.allDocuments')}
            </h2>
            {documents.settled && total > 0 && (
              <span className="text-app-muted text-[13px]">
                {t('studentPortal.regulations.showing', { shown: items.length, total })}
              </span>
            )}
          </div>

          {!documents.settled ? (
            <div className={`grid gap-3 ${view === 'grid' ? 'md:grid-cols-2' : ''}`}>
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <Skeleton key={index} className="h-[66px] w-full rounded-2xl" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="student-reg-empty">
              <ScrollText size={32} />
              <p className="text-app text-base font-semibold">
                {filtering
                  ? t('studentPortal.regulations.emptyTitle')
                  : t('studentPortal.home.regulations.empty')}
              </p>
              <p className="text-sm">
                {filtering
                  ? t('studentPortal.regulations.emptyHint')
                  : t('studentPortal.regulations.emptyAll')}
              </p>
            </div>
          ) : (
            <ul className={`grid gap-3 ${view === 'grid' ? 'md:grid-cols-2' : ''}`}>
              {items.map((item) => (
                <li key={item.id}>
                  <RegulationCard
                    item={item}
                    onPreview={() => setPreviewing(item)}
                    onDownload={() => download(item)}
                  />
                </li>
              ))}
            </ul>
          )}

          {items.length < total && (
            <div className="flex justify-center">
              <button
                type="button"
                disabled={documents.isLoading}
                onClick={() => setLimit((value) => value + PAGE)}
                className="student-reg-more"
              >
                {t('studentPortal.regulations.showMore')}
              </button>
            </div>
          )}
        </section>
      </div>

      {previewing?.fileUrl && (
        <FilePreviewDialog
          file={{
            url: previewing.fileUrl,
            name: previewing.originalFilename || previewing.title,
            mimeType: previewing.contentType || undefined,
          }}
          onClose={() => setPreviewing(null)}
        />
      )}
    </div>
  )
}

/** Nhãn loại tệp hiện trên biểu tượng (PDF, DOCX…), lấy từ tên tệp gốc hoặc kiểu nội dung. */
function fileBadge(item: StudentRegulation) {
  const extension = (item.originalFilename ?? '').split('.').pop()
  if (extension && extension !== item.originalFilename) return extension.slice(0, 4).toUpperCase()
  const type = item.contentType ?? ''
  if (type.includes('pdf')) return 'PDF'
  if (type.includes('markdown')) return 'MD'
  if (type.includes('sheet') || type.includes('excel')) return 'XLS'
  if (type.includes('word') || type.includes('document')) return 'DOC'
  if (type.startsWith('text/')) return 'TXT'
  if (type.startsWith('image/')) return 'IMG'
  return 'FILE'
}

/** Một văn bản: biểu tượng tệp, tên, danh mục và ngày cập nhật, nút xem và tải về. */
function RegulationCard({
  item,
  onPreview,
  onDownload,
}: {
  item: StudentRegulation
  onPreview: () => void
  onDownload: () => void
}) {
  const { t } = useTranslation()
  const hasFile = Boolean(item.fileUrl)
  return (
    <article className="student-reg-card">
      <button
        type="button"
        disabled={!hasFile}
        onClick={onPreview}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
      >
        <span className="student-reg-file" aria-hidden>
          <span>{fileBadge(item)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <strong className="text-app block truncate text-[15px] font-semibold">
            {readableRegulationTitle(item.title)}
          </strong>
          <span className="text-app-muted mt-0.5 block truncate text-xs">
            {item.categoryName || t('studentPortal.home.regulations.general')}
            {item.updatedAt && ` · ${formatDate(item.updatedAt)}`}
          </span>
        </span>
      </button>
      {hasFile ? (
        <div className="flex shrink-0 items-center">
          <button type="button" onClick={onPreview} className="student-reg-action">
            <Eye size={16} />
            <span className="hidden sm:inline">{t('studentPortal.regulations.preview')}</span>
          </button>
          <span className="bg-app-border mx-1 h-5 w-px" aria-hidden />
          <button
            type="button"
            onClick={onDownload}
            title={t('studentPortal.regulations.download')}
            aria-label={t('studentPortal.regulations.download')}
            className="student-reg-action"
          >
            <Download size={16} />
          </button>
        </div>
      ) : (
        <span className="text-app-muted shrink-0 text-xs">
          {t('studentPortal.regulations.noFile')}
        </span>
      )}
    </article>
  )
}
