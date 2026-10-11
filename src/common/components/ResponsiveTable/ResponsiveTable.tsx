import { useTranslation } from 'react-i18next'
import type { DataTableColumn, ResponsiveTableProps } from '../../types'
import { LoadingOverlay } from '../LoadingOverlay'

const ALIGN_CLASS = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
} as const

function isBadgeColumn<T>(column: DataTableColumn<T>) {
  return column.dataColumn === 'status' || column.dataColumn === 'priority'
}

/**
 * Bảng dữ liệu responsive dùng chung cho phân hệ sinh viên: hiển thị `<table>` từ
 * `md` trở lên và tự sinh danh sách card ở mobile từ cùng một mảng `columns`, tái
 * dùng nguyên `render()` của từng cột nên card luôn khớp 100% dữ liệu/hành động/i18n
 * với bảng desktop — không cần viết layout card riêng cho từng trang.
 */
export function ResponsiveTable<T>({
  rows,
  columns,
  getRowKey,
  isLoading = false,
  loadingContent,
  emptyContent,
  minWidth,
  onRowClick,
  isRowSelected,
  rowClassName = '',
  className = '',
  renderCard,
}: ResponsiveTableProps<T>) {
  const { t } = useTranslation()
  const resolvedEmpty = emptyContent ?? t('common.noData')

  if (isLoading) {
    return <LoadingOverlay title={loadingContent} />
  }

  if (rows.length === 0) {
    return <div className="text-app-muted px-3 py-12 text-center">{resolvedEmpty}</div>
  }

  return (
    <div className={className}>
      <table
        className="sticky-head hidden w-full min-w-full border-collapse whitespace-nowrap text-[13px] md:table"
        style={{ minWidth }}
      >
        <colgroup>
          {columns.map((column) => (
            <col
              key={column.key}
              // Cột STT luôn 50px, đồng bộ với DataTable.
              style={
                column.dataColumn === 'index'
                  ? { width: 50, minWidth: 50, maxWidth: 50 }
                  : { width: column.width, minWidth: column.minWidth }
              }
            />
          ))}
        </colgroup>
        <thead className="table-head text-app-muted">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`${column.dataColumn === 'index' ? 'px-1' : 'px-3'} py-2.5 font-semibold ${ALIGN_CLASS[column.align ?? 'center']} ${column.headerClassName ?? ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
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
                    className={`${column.dataColumn === 'index' ? 'px-1' : 'px-3'} py-2.5 ${ALIGN_CLASS[column.align ?? 'left']} ${column.cellClassName ?? ''}`}
                  >
                    {column.render(row, index)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="space-y-2 md:hidden">
        {rows.map((row, index) => {
          const selected = isRowSelected?.(row) ?? false
          const customRowClass =
            typeof rowClassName === 'function' ? rowClassName(row) : rowClassName
          if (renderCard) {
            return (
              <div
                key={getRowKey(row)}
                onClick={() => onRowClick?.(row)}
                data-selected={selected || undefined}
                className={`border-app-border bg-surface rounded-xl border p-3 ${onRowClick ? 'cursor-pointer' : ''} ${selected ? 'border-primary bg-secondary/20' : ''} ${customRowClass}`}
              >
                {renderCard(row, index)}
              </div>
            )
          }
          const indexColumn = columns.find((column) => column.dataColumn === 'index')
          const badgeColumns = columns.filter(isBadgeColumn)
          const bodyColumns = columns.filter(
            (column) => column !== indexColumn && !isBadgeColumn(column) && !column.hideOnCard,
          )
          const [titleColumn, ...restColumns] = bodyColumns

          return (
            <div
              key={getRowKey(row)}
              onClick={() => onRowClick?.(row)}
              data-selected={selected || undefined}
              className={`border-app-border bg-surface space-y-2 rounded-xl border p-3 ${onRowClick ? 'cursor-pointer' : ''} ${selected ? 'bg-secondary/20' : ''} ${customRowClass}`}
            >
              {(indexColumn || badgeColumns.length > 0) && (
                <div className="flex items-start justify-between gap-2">
                  {indexColumn ? (
                    <span className="text-app-muted shrink-0">
                      #{indexColumn.render(row, index)}
                    </span>
                  ) : (
                    <span />
                  )}
                  <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
                    {badgeColumns.map((column) => (
                      <span key={column.key}>{column.render(row, index)}</span>
                    ))}
                  </div>
                </div>
              )}
              {titleColumn && (
                <div className="text-app font-semibold">{titleColumn.render(row, index)}</div>
              )}
              {restColumns.length > 0 && (
                <div className="divide-app-border divide-y">
                  {restColumns.map((column) => (
                    <div key={column.key} className="py-2 first:pt-0 last:pb-0">
                      <p className="text-app-muted text-xs">{column.header}</p>
                      <div className="text-app mt-0.5 font-medium">{column.render(row, index)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
