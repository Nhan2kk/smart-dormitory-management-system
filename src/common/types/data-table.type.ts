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
  /**
   * Ghim cột vào mép trái khi cuộn ngang. Cột ghim phải có `width` dạng số (px) và phải nằm liền
   * nhau ở đầu bảng — vị trí `left` được cộng dồn từ độ rộng các cột ghim đứng trước.
   */
  pinned?: 'left'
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
  /** Tự dựng nội dung card mobile thay cho layout sinh tự động từ `columns` (bảng desktop không đổi). */
  renderCard?: (row: T, index: number) => ReactNode
}
