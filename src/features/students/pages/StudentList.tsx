import { Plus, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components/Button/button'
import { Pagination } from '../../../common/components/Pagination'
import { DEFAULT_PAGE_SIZE } from '../../../common/constants'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { getErrorMessage } from '../../../common/services/interceptor'
import { StudentDetails } from '../components/StudentDetails'
import { StudentFilters } from '../components/StudentFilters'
import { StudentForm } from '../components/StudentForm'
import { StudentTable } from '../components/StudentTable'
import { useStudents } from '../hooks/useStudents'
import type {
  Student,
  StudentFilters as Filters,
  StudentInput,
  StudentPanel,
} from '../../../common/types'

export function StudentList() {
  const { t } = useTranslation()
  const [filters, setFilters] = useState<Filters>({ keyword: '', status: 'all', room: '' })
  const [panel, setPanel] = useState<StudentPanel>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const debouncedKeyword = useDebounce(filters.keyword)
  const query = useMemo(
    () => ({
      page: currentPage - 1,
      size: DEFAULT_PAGE_SIZE,
      keyword: debouncedKeyword,
      status: filters.status,
      room: filters.room,
    }),
    [currentPage, debouncedKeyword, filters.room, filters.status],
  )
  const {
    students,
    totalElements,
    totalPages,
    isLoading,
    error,
    createStudent,
    updateStudent,
    deleteStudent,
  } = useStudents(query)
  const { notify } = useAppStore()
  const safePage = Math.min(currentPage, Math.max(1, totalPages))

  const save = async (input: StudentInput) => {
    try {
      if (panel?.mode === 'edit') await updateStudent(panel.student.id, input)
      else await createStudent(input)
      notify(t(panel?.mode === 'edit' ? 'students.updated' : 'students.created'))
      setPanel(null)
    } catch (requestError) {
      notify(t(getErrorMessage(requestError)), 'error')
      throw requestError
    }
  }
  const remove = async (student: Student) => {
    if (!window.confirm(t('students.deleteConfirm', { name: student.fullName }))) return
    try {
      await deleteStudent(student.id)
      notify(t('students.deleted'))
    } catch (requestError) {
      notify(t(getErrorMessage(requestError)), 'error')
    }
  }

  return (
    <section className="flex h-full min-h-0 flex-col">
      <div className="mb-4 flex shrink-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-app text-[22px] font-extrabold tracking-tight">
            {t('students.title')}
          </h1>
          <p className="text-app-muted mt-2">{t('students.description')}</p>
        </div>
        <Button
          onClick={() => setPanel({ mode: 'create' })}
          className="flex items-center justify-center gap-2"
        >
          <Plus size={17} />
          {t('students.add')}
        </Button>
      </div>
      <div className="surface-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl">
        <StudentFilters
          filters={filters}
          onChange={(nextFilters) => {
            setFilters(nextFilters)
            setCurrentPage(1)
          }}
        />
        {error ? (
          <div className="text-danger p-5 text-center">{t(error)}</div>
        ) : (
          <div className="min-h-0 flex-1">
            <StudentTable
              students={students}
              isLoading={isLoading}
              onView={(student) => setPanel({ mode: 'view', student })}
              onEdit={(student) => setPanel({ mode: 'edit', student })}
              onDelete={(student) => void remove(student)}
            />
          </div>
        )}
        <div className="border-app-border shrink-0 border-t px-5 py-3">
          <Pagination
            currentPage={safePage}
            totalItems={totalElements}
            pageSize={DEFAULT_PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>
      {panel && (
        <div
          className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
          onMouseDown={() => setPanel(null)}
        >
          <div
            className="bg-surface app-scrollbar max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl p-5 shadow-2xl"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-app text-xl font-bold">
                {t(
                  panel.mode === 'create'
                    ? 'students.add'
                    : panel.mode === 'edit'
                      ? 'students.update'
                      : 'students.details',
                )}
              </h2>
              <button
                type="button"
                title={t('common.close')}
                onClick={() => setPanel(null)}
                className="text-app-muted interactive-muted rounded-lg p-2"
              >
                <X size={20} />
              </button>
            </div>
            {panel.mode === 'view' ? (
              <StudentDetails student={panel.student} />
            ) : (
              <StudentForm
                student={panel.mode === 'edit' ? panel.student : null}
                onSubmit={save}
                onCancel={() => setPanel(null)}
              />
            )}
          </div>
        </div>
      )}
    </section>
  )
}
