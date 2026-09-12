import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { DataTableProps } from '../../types'
import { LoadingOverlay } from '../LoadingOverlay'
import { Pagination } from '../Pagination'

const DEFAULT_PAGE_SIZE = 20

const ALIGN_CLASS = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
} as const

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  isLoading = false,
  loadingContent,
  emptyContent,
  minWidth,
  pagination = {},
  onRowClick,
  isRowSelected,
  rowClassName = '',
  className = '',
}: DataTableProps<T>) {
  const { t } = useTranslation()
  const [internalPage, setInternalPage] = useState(1)
  const [internalPageSize, setInternalPageSize] = useState(DEFAULT_PAGE_SIZE)
  const paginationConfig = pagination === false ? null : pagination
  const currentPage = paginationConfig?.currentPage ?? internalPage
  const pageSize = paginationConfig?.pageSize ?? internalPageSize
  const isServerPaginated = paginationConfig?.totalItems !== undefined
  const totalItems = paginationConfig?.totalItems ?? rows.length
  const visibleRows =
    paginationConfig && !isServerPaginated
      ? rows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
      : rows

  const changePage = (page: number) => {
    setInternalPage(page)
    paginationConfig?.onPageChange?.(page)
  }

  const changePageSize = (nextPageSize: number) => {
    setInternalPageSize(nextPageSize)
    setInternalPage(1)
    paginationConfig?.onPageSizeChange?.(nextPageSize)
  }

  return (
    <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${className}`}>
      <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
        <table
          className="w-full min-w-full border-collapse whitespace-nowrap text-[13px]"
          style={{ minWidth }}
        >
          <colgroup>
            {columns.map((column) => (
              <col key={column.key} style={{ width: column.width, minWidth: column.minWidth }} />
            ))}
          </colgroup>
          <thead className="table-head text-app-muted sticky top-0 z-10">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`px-3 py-2.5 font-semibold ${ALIGN_CLASS[column.align ?? 'center']} ${column.headerClassName ?? ''}`}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} className="p-0">
                  <LoadingOverlay title={loadingContent} />
                </td>
              </tr>
            ) : visibleRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-app-muted px-3 py-12 text-center">
                  {emptyContent ?? t('common.noData')}
                </td>
              </tr>
            ) : (
              visibleRows.map((row, index) => {
                const selected = isRowSelected?.(row) ?? false
                const customRowClass =
                  typeof rowClassName === 'function' ? rowClassName(row) : rowClassName
                return (
                  <tr
                    key={getRowKey(row)}
                    data-selected={selected || undefined}
                    onClick={() => onRowClick?.(row)}
                    className={`${onRowClick ? 'cursor-pointer' : ''} ${customRowClass}`}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        data-column={column.dataColumn}
                        className={`px-3 py-2.5 ${ALIGN_CLASS[column.align ?? 'left']} ${column.cellClassName ?? ''}`}
                      >
                        {column.render(
                          row,
                          paginationConfig && !isServerPaginated
                            ? (currentPage - 1) * pageSize + index
                            : index,
                        )}
                      </td>
                    ))}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      {paginationConfig && (
        <div className="border-app-border shrink-0 border-t px-3 py-3">
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            pageSize={pageSize}
            onPageChange={changePage}
            onPageSizeChange={changePageSize}
            pageSizeOptions={paginationConfig.pageSizeOptions}
          />
        </div>
      )}
    </div>
  )
}
