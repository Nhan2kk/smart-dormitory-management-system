import { X, Users, User, UserCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pagination } from '../../../common/components/Pagination'
import { DEFAULT_PAGE_SIZE } from '../../../common/constants'
import { useDebounce } from '../../../common/hooks/useDebounce'
import { StudentDetails } from '../components/StudentDetails'
import { StudentFilters } from '../components/StudentFilters'
import { StudentTable } from '../components/StudentTable'
import { useStudents } from '../hooks/useStudents'

import type {
  StudentFilters as Filters,
  StudentPanel,
} from '../../../common/types'

export function StudentList() {
  const { t } = useTranslation()
  const [filters, setFilters] = useState<Filters>({ keyword: '', faculty: '', course: '', room: '', residencyStatus: 'all' })
  const [panel, setPanel] = useState<StudentPanel>(null)
  const [currentPage, setCurrentPage] = useState(1)
  
  const debouncedKeyword = useDebounce(filters.keyword)
  
  const query = useMemo(
    () => ({
      page: currentPage - 1,
      size: DEFAULT_PAGE_SIZE,
      keyword: debouncedKeyword,
      faculty: filters.faculty,
      course: filters.course,
      room: filters.room,
      residencyStatus: filters.residencyStatus,
    }),
    [currentPage, debouncedKeyword, filters.faculty, filters.course, filters.room, filters.residencyStatus],
  )
  
  const {
    students,
    totalElements,
    totalPages,
    isLoading,
    error,
  } = useStudents(query)
  
  const safePage = Math.min(currentPage, Math.max(1, totalPages))

  // Calculate statistics from current data
  const maleCount = students.filter(s => s.gender === 'male').length;
  const femaleCount = students.filter(s => s.gender === 'female').length;
  const totalStats = maleCount + femaleCount;
  
  const malePercentage = totalStats ? Math.round((maleCount / totalStats) * 100) : 0;
  const femalePercentage = totalStats ? Math.round((femaleCount / totalStats) * 100) : 0;

  return (
    <section className="flex h-full w-full min-h-0 flex-col overflow-hidden">
      <div className="mb-2 flex shrink-0 flex-col gap-4">
        <div>
          <h1 className="text-slate-900 text-[22px] font-extrabold tracking-tight">
            Danh sách Sinh viên
          </h1>
          {/* <p className="text-slate-500 mt-1">Giám sát và kiểm soát danh sách sinh viên nội trú</p> */}
        </div>
        
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Users size={24} />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Tổng sinh viên</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{totalStats}</div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <User size={24} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Nam</div>
              <div className="flex items-end gap-2 mt-1">
                <div className="text-2xl font-bold text-slate-900">{maleCount}</div>
                <div className="text-sm font-medium text-indigo-600 mb-1">{malePercentage}%</div>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
              <UserCheck size={24} />
            </div>
            <div className="flex-1">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Nữ</div>
              <div className="flex items-end gap-2 mt-1">
                <div className="text-2xl font-bold text-slate-900">{femaleCount}</div>
                <div className="text-sm font-medium text-pink-600 mb-1">{femalePercentage}%</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
        <StudentFilters
          filters={filters}
          onChange={(nextFilters) => {
            setFilters(nextFilters)
            setCurrentPage(1)
          }}
        />
        
        {error ? (
          <div className="text-red-500 p-5 text-center">{t(error)}</div>
        ) : (
          <div className="min-h-0 flex-1 overflow-hidden">
            <StudentTable
              students={students}
              isLoading={isLoading}
              onView={(student) => setPanel({ mode: 'view', student })}
            />
          </div>
        )}
        
        <div className="border-t border-slate-200 px-5 py-3">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm p-4"
          onMouseDown={() => setPanel(null)}
        >
          <div
            className="bg-white w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl flex flex-col max-h-[90vh]"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 shrink-0">
              <h2 className="text-lg font-bold text-slate-900">Chi tiết sinh viên</h2>
              <button
                type="button"
                onClick={() => setPanel(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <StudentDetails student={panel.student} />
            </div>
            
            <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4 shrink-0 flex justify-end">
              <button
                onClick={() => setPanel(null)}
                className="rounded-xl bg-slate-900 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
