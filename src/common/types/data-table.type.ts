import type { CSSProperties, ReactNode } from 'react'

export type DataTableColumnAlign = 'left' | 'center' | 'right'

export type DataTableColumn<T> = {
  key: string
  header: ReactNode
  render: (row: T, index: number) => ReactNode
  width?: CSSProperties['width']
  minWidth?: CSSProperties['minWidth']
  align?: DataTableColumnAlign
  dataColumn?: string
  headerClassName?: string
  cellClassName?: string
  /** Ẩn cột này khỏi card mobile của `ResponsiveTable` (vẫn hiển thị ở bảng desktop). */
  hideOnCard?: boolean
}

export type DataTablePagination = {
  currentPage?: number
  pageSize?: number
  totalItems?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: readonly number[]
}

export type DataTableProps<T> = {
  rows: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string | number
  isLoading?: boolean
  loadingContent?: ReactNode
  emptyContent?: ReactNode
  minWidth?: CSSProperties['minWidth']
  pagination?: DataTablePagination | false
  onRowClick?: (row: T) => void
  isRowSelected?: (row: T) => boolean
  rowClassName?: string | ((row: T) => string)
  className?: string
}

export type ResponsiveTableProps<T> = {
  rows: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string | number
  isLoading?: boolean
  loadingContent?: ReactNode
  emptyContent?: ReactNode
  minWidth?: CSSProperties['minWidth']
  onRowClick?: (row: T) => void
  isRowSelected?: (row: T) => boolean
  rowClassName?: string | ((row: T) => string)
  className?: string
}
