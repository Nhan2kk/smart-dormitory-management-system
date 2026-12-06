import type { CSSProperties, ReactNode } from 'react'

export type DataTableColumnAlign = 'left' | 'center' | 'right'

export type DataTableColumn<T> = {
  key: string
  exportValue?: (row: T) => string | number | null
  exportType?: 'text' | 'number' | 'date'
  header: ReactNode
  render: (row: T, index: number) => ReactNode
  width?: CSSProperties['width']
  minWidth?: CSSProperties['minWidth']
  maxWidth?: number
  /**
   * Cột có được nới thêm khi bảng còn dư chiều ngang không. Mặc định: có, trừ cột giá trị ngắn (key `code`, kết thúc
   * bằng `Code`, hoặc `room`/`bed`/`floor`/`gender`) co vừa nội dung.
   */
  grow?: boolean
  align?: DataTableColumnAlign
  /**
   * `index` (STT) và `actions` (Thao tác) là cột đặc biệt: không sắp xếp, không đổi độ rộng,
   * không ẩn; cột `actions` mặc định ghim phải.
   */
  dataColumn?: string
  headerClassName?: string
  cellClassName?: string
  pinned?: 'left' | 'right' | false
  pinnable?: boolean
  resizable?: boolean
  sortable?: boolean
  /** Ẩn menu ba chấm của riêng cột này. */
  showColumnMenu?: boolean
  sortValue?: (row: T) => string | number | Date | null | undefined
  sortKey?: string
  /** Ẩn cột này khỏi card mobile (vẫn hiển thị ở bảng desktop). */
  hideOnCard?: boolean
  /** Vai trò của cột trong phần đầu card mobile. */
  mobileRole?: 'title' | 'subtitle'
  /** Thứ tự hiển thị trong phần chi tiết card mobile. */
  mobileOrder?: number
  /** Số cột chiếm trong lưới chi tiết card mobile. */
  mobileSpan?: 1 | 2 | 3
}

export type DataTablePagination = {
  currentPage?: number
  pageSize?: number
  totalItems?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: readonly number[]
}

export type DataTableSort = { key: string; order: 'asc' | 'desc' } | null

/** Trạng thái sắp xếp phía server do trang cha giữ, truyền xuống bảng. */
export type DataTableServerSorting = {
  value: DataTableSort
  onChange: (sort: DataTableSort) => void
}

export type DataTableSelectionAction = {
  key: string
  label: ReactNode
  onClick: (selectedKeys: (string | number)[]) => void
}

export type DataTableFeatures<T> = {
  pinning?: { enabled: boolean }
  resizing?: { enabled: boolean }
  sorting?: {
    enabled: boolean
    mode: 'client' | 'server'
    value?: DataTableSort
    onChange?: (sort: DataTableSort) => void
  }
  selection?: {
    enabled: boolean
    type: 'radio' | 'checkbox'
    selectedKeys?: (string | number)[]
    onChange?: (keys: (string | number)[]) => void
    actions?: DataTableSelectionAction[]
    showToolbar?: boolean
    isRowSelectable?: (row: T) => boolean
    preserveOnPageChange?: boolean
    /** Bật chọn bằng dòng cho radio; checkbox luôn hỗ trợ bấm dòng để bật/tắt chọn. */
    selectOnRowClick?: boolean
  }
}

export type DataTableProps<T> = {
  rows: T[]
  columns: DataTableColumn<T>[]
  getRowKey: (row: T) => string | number
  isLoading?: boolean
  loadingContent?: ReactNode
  /**
   * Cách hiển thị lúc tải lần đầu (chưa có dòng nào): `skeleton` (mặc định, các dòng xám có dải
   * sáng) hoặc `overlay` (spinner).
   */
  loadingVariant?: 'overlay' | 'skeleton'
  emptyContent?: ReactNode
  minWidth?: CSSProperties['minWidth']
  /** Giữ kích thước cột ổn định theo colgroup cả khi tắt công cụ cột. */
  tableLayout?: CSSProperties['tableLayout']
  pagination?: DataTablePagination | false
  onRowClick?: (row: T) => void
  isRowSelected?: (row: T) => boolean
  rowClassName?: string | ((row: T) => string)
  className?: string
  reportExport?: false | { title?: string; loadRows?: () => Promise<T[]> }
  tableId?: string
  layoutPersistence?: { mode: 'local'; scopeKey: string }
  features?: DataTableFeatures<T>
  mobileRowActionLabel?: ReactNode
  mobileGridColumns?: 2 | 3
  /**
   * Thao tác trên cột (sắp xếp, ghim, đổi độ rộng, ẩn/hiện) — mặc định bật. Bố cục được lưu theo
   * người dùng khi có `tableId`. Tắt cho bảng nhỏ/bảng trong modal bằng `columnTools={false}`.
   */
  columnTools?: boolean
  /** Dòng tổng cuối bảng, theo `key` của cột (vd. tổng nợ, tổng doanh thu). */
  summaryRow?: Partial<Record<string, ReactNode>>
  /** Tự dựng nội dung card mobile thay cho card sinh tự động từ `columns`. */
  renderCard?: (row: T, index: number) => ReactNode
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
  /**
   * Sắp xếp theo cột do trang cha giữ (thường gửi lên API): cột có `sortKey` thì bấm tiêu đề để
   * đổi tăng dần → giảm dần → bỏ sắp xếp.
   */
  sorting?: DataTableServerSorting
}
