import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { Plus, Upload, X, Users, User, UserCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import {
  Button,
  PageSkeleton,
  PermissionGate,
  Skeleton,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  StatCard,
  StatCardGrid,
  RefreshButton,
} from '../../../common/components'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
import { PERMISSIONS } from '../../../common/constants'
import { saveBlob } from '../../../common/utils/file-download'
import { getSidebarAccentColor } from '../../../common/utils/sidebar-accent'
import { localizeSystemText } from '../../../common/utils/system-text'
import { studentApi } from '../api/student.api'
import { StudentCreateDialog } from '../components/StudentCreateDialog'
import { StudentDetails } from '../components/StudentDetails'
import { StudentFilters } from '../components/StudentFilters'
import { StudentImportDialog } from '../components/StudentImportDialog'
import { StudentTable } from '../components/StudentTable'
import { DEFAULT_STUDENT_FILTERS, RESIDENCY_CLASSES, RESIDENCY_STATUSES } from '../constants'
import { useStudents, useStudentStats } from '../hooks/useStudents'

import type { DataTableSort, StudentFilters as Filters, StudentPanel } from '../../../common/types'

export function StudentList() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const [filters, setFilters] = useState<Filters>({
    keyword: '',
    ...DEFAULT_STUDENT_FILTERS,
  })
  const [panel, setPanel] = useState<StudentPanel>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [creating, setCreating] = useState(false)
  const [importOpen, setImportOpen] = useState(false)

  const query = useMemo(
    () => ({
      page: currentPage - 1,
      size: pageSize,
      keyword: filters.keyword,
      faculty: filters.faculty,
      course: filters.course,
      room: filters.room,
      residencyStatus: filters.residencyStatus,
      sortBy: sort?.key ?? null,
      sortDirection: sort?.order ?? null,
    }),
    [
      currentPage,
      pageSize,
      filters.keyword,
      filters.faculty,
      filters.course,
      filters.room,
      filters.residencyStatus,
      sort,
    ],
  )

  const { students, totalElements, totalPages, isLoading, error, reload } = useStudents(query)

  useEffect(() => {
    if (error) notify(t(error), 'error')
  }, [error, notify, t])

  const stats = useStudentStats()
  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(isLoading)

  const safePage = Math.min(currentPage, Math.max(1, totalPages))

  const totalStats = stats.totalStudents
  const maleCount = stats.maleCount
  const femaleCount = stats.femaleCount

  const malePercentage = totalStats ? Math.round((maleCount / totalStats) * 100) : 0
  const femalePercentage = totalStats ? Math.round((femaleCount / totalStats) * 100) : 0

  const reloadAll = () => {
    void reload()
    void stats.reload()
  }

  const reportError = (cause: unknown) =>
    notify(
      cause instanceof Error ? localizeSystemText(cause.message, t) : t('common.unknownError'),
      'error',
    )

  /** Tải tệp mẫu từ popup nhập sinh viên. */
  const handleDownloadTemplate = async () => {
    try {
      saveBlob(
        await studentApi.downloadImportTemplate(getSidebarAccentColor()),
        'mau-nhap-danh-sach-sinh-vien.xlsx',
      )
    } catch (cause) {
      reportError(cause)
    }
  }

  if (!ready)
    return (
      <PageSkeleton className="flex min-h-full w-full flex-col md:h-full md:min-h-0 md:overflow-hidden">
        <SkeletonPageHeader
          title={t('students.title')}
          actions={['w-32', 'w-28', 'w-32']}
          className="h-14"
        />
        <SkeletonStatCards count={3} className="mb-2" />
        <div className="mb-3 flex flex-wrap gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-7 w-28 rounded-full" />
          ))}
        </div>
        <SkeletonTablePanel toolbar columns={7} className="md:flex-1" />
      </PageSkeleton>
    )

  return (
    <section className="flex min-h-full w-full flex-col md:h-full md:min-h-0 md:overflow-hidden">
      <div className="flex shrink-0 flex-col gap-0 !py-0">
        <div className="flex flex-wrap h-14 items-center justify-between gap-2">
          <h1 className="text-app text-[22px] font-semibold tracking-tight">
            {t('students.title')}
          </h1>
          <div className="app-page-actions flex flex-wrap items-center justify-end gap-2">
            <PermissionGate permission={PERMISSIONS.STUDENT_UPDATE}>
              <Button type="button" variant="sidebar" onClick={() => setCreating(true)}>
                <Plus size={16} />
                {t('students.add')}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.STUDENT_UPDATE}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setImportOpen(true)}
                className="flex items-center gap-2"
              >
                <Upload size={16} />
                {t('imports.open')}
              </Button>
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.STUDENT_EXPORT}>
              <ExportButton tableId="management-students" type="button" variant="sidebar" />
            </PermissionGate>
            <RefreshButton onClick={() => void reload()} loading={isLoading} />
          </div>
        </div>

        {/* Statistics Cards */}
        <StatCardGrid count={3} className="mb-2">
          <StatCard
            tone="blue"
            icon={Users}
            label={t('students.totalStudents')}
            value={totalStats.toLocaleString()}
            meta={[
              { label: t('students.gender.male'), value: maleCount.toLocaleString() },
              { label: t('students.gender.female'), value: femaleCount.toLocaleString() },
            ]}
          />
          <StatCard
            tone="violet"
            icon={User}
            label={t('students.gender.male')}
            value={maleCount.toLocaleString()}
            note={{ text: `${malePercentage}%` }}
          />
          <StatCard
            tone="red"
            icon={UserCheck}
            label={t('students.gender.female')}
            value={femaleCount.toLocaleString()}
            note={{ text: `${femalePercentage}%` }}
          />
        </StatCardGrid>

        {/* Số sinh viên theo trạng thái lưu trú — bấm để lọc danh sách, bấm lại để bỏ lọc */}
        {stats.residencyCounts && (
          <div
            className=" flex flex-wrap gap-2"
            role="group"
            aria-label={t('students.fields.residencyStatus')}
          >
            {RESIDENCY_STATUSES.map((status) => {
              const active = filters.residencyStatus === status
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFilters((current) => ({
                      ...current,
                      residencyStatus: active ? 'all' : status,
                    }))
                    setCurrentPage(1)
                  }}
                  className={`status-badge cursor-pointer gap-1.5 px-3 py-1 text-[13px] transition ${RESIDENCY_CLASSES[status]} ${
                    active ? 'ring-2 ring-offset-1' : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  {t(`students.residencyStatus.${status}`)}
                  <span className="font-bold">
                    {(stats.residencyCounts?.[status] ?? 0).toLocaleString()}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="bg-surface border-app-border flex flex-none flex-col overflow-visible rounded-xl border shadow-sm md:min-h-0 md:flex-1 md:overflow-hidden">
        <StudentFilters
          filters={filters}
          onChange={(nextFilters) => {
            setFilters(nextFilters)
            setCurrentPage(1)
          }}
        />

        <div className="flex flex-none flex-col overflow-visible md:min-h-0 md:flex-1 md:overflow-hidden">
          <StudentTable
            students={students}
            isLoading={isLoading}
            currentPage={safePage}
            pageSize={pageSize}
            totalItems={totalElements}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
            sort={sort}
            onSortChange={(nextSort) => {
              setSort(nextSort)
              setCurrentPage(1)
            }}
            layoutScope={user?.id ?? ''}
            onView={(student) => setPanel({ mode: 'view', student })}
          />
        </div>
      </div>

      {panel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center mobile-overlay backdrop-blur-sm p-4"
          onMouseDown={() => setPanel(null)}
        >
          <div
            className="bg-surface w-full max-w-2xl overflow-hidden rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-app-border px-5 py-4 shrink-0">
              <h2 className="text-[18px] font-semibold text-app">Chi tiết sinh viên</h2>
              <button
                type="button"
                onClick={() => setPanel(null)}
                className="rounded-xl p-2 text-app-muted hover:bg-surface-muted hover:text-app-muted transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <StudentDetails student={panel.student} />
            </div>

            <div className="border-t border-app-border bg-surface-muted px-5 py-4 shrink-0 flex justify-end">
              <button
                onClick={() => setPanel(null)}
                className="rounded-xl bg-primary px-5 py-2 text-[13px] font-semibold text-on-primary shadow-sm hover:bg-primary transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {creating && <StudentCreateDialog onClose={() => setCreating(false)} onCreated={reloadAll} />}
      {importOpen && (
        <StudentImportDialog
          onDownloadTemplate={handleDownloadTemplate}
          onClose={() => setImportOpen(false)}
          onImported={reloadAll}
        />
      )}
    </section>
  )
}
