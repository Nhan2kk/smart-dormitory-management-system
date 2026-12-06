import { isTableExporting, setTableExporting } from '../../utils/table-export-state'
import { SkeletonMobileCards, SkeletonTableRows } from '../Motion'
import { AppStoreContext } from '../../../app/store'
import { getReportExportSource } from '../../hooks/useReportExportSource'
import { exportTable } from '../../services/report-export'
import { getReportExportConfig } from '../../utils/report-export-config'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  MoreVertical,
  MoveHorizontal,
  PinOff,
  Settings,
  Columns3,
} from 'lucide-react'
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { AuthStoreContext } from '../../../app/store/auth.store'
import type { DataTableColumn, DataTableProps, DataTableSort } from '../../types'
import { FloatingLayer } from '../FloatingLayer/FloatingLayer'
import { LoadingOverlay } from '../LoadingOverlay'
import { Pagination } from '../Pagination'
import { DataTableSelectionToolbar } from './DataTableSelectionToolbar'
import './column-menu.css'

const DEFAULT_PAGE_SIZE = 20
const SELECTION_WIDTH = 48
/** Độ rộng cơ sở của cột STT; tiêu đề dài hơn vẫn được hiển thị đầy đủ. */
const INDEX_WIDTH = 50
type PinSide = 'left' | 'right' | false
// `hidden` thêm sau nên không bắt buộc: bố cục đã lưu trước đây vẫn đọc được.
type Layout = {
  version: 1
  widths: Record<string, number>
  pins: Record<string, PinSide>
  hidden?: Record<string, boolean>
}
const emptyLayout = (): Layout => ({ version: 1, widths: {}, pins: {}, hidden: {} })
const isSpecialColumn = (column: { dataColumn?: string }) =>
  column.dataColumn === 'index' || column.dataColumn === 'actions'
/**
 * Cột giá trị ngắn, cố định (mã: key `code`/`...Code`; phòng, giường, tầng, giới tính) hoặc cột đặt grow=false:
 * co vừa nội dung, không nới khi bảng dư chiều ngang.
 */
const FIT_COLUMN_KEY = /(^code|Code)$|^(room|bed|floor|gender)$/
const isFitColumn = (column: { key: string; grow?: boolean }) =>
  column.grow === false || (column.grow === undefined && FIT_COLUMN_KEY.test(column.key))
/** Cột được chia phần chiều ngang còn dư. */
/** Trần độ rộng tự khớp của cột mã khi cột không đặt maxWidth. */
const FIT_MAX_WIDTH = 360
const isStretchable = (column: { key: string; grow?: boolean; dataColumn?: string }) =>
  !isSpecialColumn(column) && !isFitColumn(column)

function savedLayout(key: string | null): Layout {
  if (!key) return emptyLayout()
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null') as Layout | null
    return value?.version === 1 && value.widths && value.pins ? value : emptyLayout()
  } catch {
    return emptyLayout()
  }
}

function px(value: CSSProperties['width']): number | undefined {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && /^\d+(\.\d+)?px$/.test(value)) return Number.parseFloat(value)
  return undefined
}

function compareValues(a: unknown, b: unknown, collator: Intl.Collator): number {
  if (a == null || a === '') return b == null || b === '' ? 0 : 1
  if (b == null || b === '') return -1
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return collator.compare(String(a), String(b))
}

/** Cột Thao tác hoặc cột Trạng thái (theo dataColumn hoặc key kết thúc bằng "status"/là "stage"). */
function isCenteredColumn(column: { key: string; dataColumn?: string }) {
  return (
    column.dataColumn === 'actions' ||
    column.dataColumn === 'status' ||
    column.key === 'actions' ||
    column.key === 'stage' ||
    /status$/i.test(column.key)
  )
}

export function DataTable<T>({
  rows,
  columns,
  getRowKey,
  isLoading = false,
  loadingContent,
  loadingVariant = 'skeleton',
  emptyContent,
  minWidth,
  tableLayout,
  pagination = {},
  onRowClick,
  isRowSelected,
  rowClassName = '',
  className = '',
  tableId,
  reportExport,
  layoutPersistence,
  features,
  mobileRowActionLabel,
  mobileGridColumns = 2,
  columnTools = true,
  summaryRow,
  renderCard,
}: DataTableProps<T>) {
  const exportLock = useRef(false)
  const notify = useContext(AppStoreContext)?.notify
  const auth = useContext(AuthStoreContext)
  const { t, i18n } = useTranslation()
  // Đọc trực tiếp context (không ném lỗi) để bảng vẫn dùng được ngoài AuthProvider.
  const currentUserId = useContext(AuthStoreContext)?.user?.id
  const [internalPage, setInternalPage] = useState(1)
  const [internalPageSize, setInternalPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [internalSort, setInternalSort] = useState<DataTableSort>(null)
  const [internalSelected, setInternalSelected] = useState<(string | number)[]>([])
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  // Bố cục nhớ theo người dùng: mặc định lấy id người đang đăng nhập, cùng định dạng khóa cũ.
  const layoutScope = layoutPersistence?.scopeKey || currentUserId
  const storageKey =
    columnTools && tableId && layoutScope ? `data-table:v1:${layoutScope}:${tableId}` : null
  const [layout, setLayout] = useState(() => savedLayout(storageKey))
  const [viewportWidth, setViewportWidth] = useState(0)
  const [measuredWidths, setMeasuredWidths] = useState<Record<string, number>>({})
  const [headerMinWidths, setHeaderMinWidths] = useState<Record<string, number>>({})
  /** Độ rộng nội dung dài nhất (đã cộng padding ô) của từng cột mã/cột grow=false trên trang đang xem. */
  const [contentWidths, setContentWidths] = useState<Record<string, number>>({})
  // Độ rộng nội dung thật của mọi cột (trang hiện tại): cột khai báo rộng hơn nội dung thì co lại cho vừa.
  const [cellWidths, setCellWidths] = useState<Record<string, number>>({})
  const tbodyRef = useRef<HTMLTableSectionElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const headerRefs = useRef<Record<string, HTMLTableCellElement | null>>({})
  const paginationForTools = pagination === false ? null : pagination
  // Bảng phân trang phía server chỉ sắp xếp được khi API hỗ trợ (mode 'server' + sortKey);
  // sắp xếp riêng trang đang xem sẽ gây hiểu nhầm nên không bật.
  const serverPaginatedTable = paginationForTools?.totalItems !== undefined
  const pinningEnabled = features?.pinning?.enabled ?? columnTools
  const resizingEnabled = features?.resizing?.enabled ?? columnTools
  const sortingEnabled = features?.sorting?.enabled ?? (columnTools && !serverPaginatedTable)
  const enabledLayout =
    columnTools ||
    features?.pinning?.enabled ||
    features?.resizing?.enabled ||
    columns.some((column) => column.pinnable === true || column.resizable === true)
  const selectionEnabled = features?.selection?.enabled === true
  const selectOnRowClick =
    selectionEnabled &&
    (features?.selection?.type === 'checkbox' || features?.selection?.selectOnRowClick === true)
  const selectedKeys = features?.selection?.selectedKeys ?? internalSelected
  const sort = features?.sorting?.value !== undefined ? features.sorting.value : internalSort
  const paginationConfig = pagination === false ? null : pagination
  const currentPage = paginationConfig?.currentPage ?? internalPage
  const pageSize = paginationConfig?.pageSize ?? internalPageSize
  const serverPaginated = paginationConfig?.totalItems !== undefined

  const defaultPin = (column: DataTableColumn<T>): PinSide =>
    column.pinned ?? (column.dataColumn === 'actions' ? 'right' : false)
  const savedPin = (column: DataTableColumn<T>): PinSide => {
    const saved = layout.pins[column.key]
    return saved === 'left' || saved === 'right' || saved === false ? saved : defaultPin(column)
  }
  const visibleColumns = useMemo(
    () =>
      columns
        .filter((column) => isSpecialColumn(column) || !layout.hidden?.[column.key])
        // Cột Thao tác và cột Trạng thái luôn canh giữa ở mọi bảng.
        .map((column) =>
          isCenteredColumn(column) ? { ...column, align: 'center' as const } : column,
        ),
    [columns, layout.hidden],
  )
  // STT luôn là cột đầu tiên: khi có cột ghim trái thì STT ghim theo để vẫn đứng trước chúng.
  const hasLeftPins = visibleColumns.some(
    (column) => column.dataColumn !== 'index' && savedPin(column) === 'left',
  )
  const pinFor = (column: DataTableColumn<T>): PinSide =>
    column.dataColumn === 'index' ? (hasLeftPins ? 'left' : false) : savedPin(column)
  const hiddenCount = columns.length - visibleColumns.length
  const isIndexColumn = (column: DataTableColumn<T>) => column.dataColumn === 'index'
  const widthFor = (column: DataTableColumn<T>) => {
    const minimum = Math.max(headerMinWidths[column.key] ?? 0, px(column.minWidth) ?? 0)
    if (isIndexColumn(column)) return Math.max(INDEX_WIDTH, minimum)
    const saved = layout.widths[column.key]
    // Cột mã vừa khớp nội dung đã đo (trần maxWidth); người dùng tự kéo độ rộng thì theo độ rộng đã lưu.
    const content = isFitColumn(column) ? contentWidths[column.key] : undefined
    if (Number.isFinite(saved) && saved >= 48 && saved <= 1200) return Math.max(minimum, saved)
    if (content !== undefined)
      return Math.max(minimum, Math.min(content, column.maxWidth ?? FIT_MAX_WIDTH))
    const declared = px(column.width) ?? px(column.minWidth) ?? 140
    // Nội dung hẹp hơn độ rộng khai báo: co về vừa nội dung (không nhỏ hơn tiêu đề) để bảng vừa một
    // màn hình khi có thể; phần dư vẫn được chia lại cho các cột nên bảng luôn đầy ngang.
    // Bảng trống (chỉ có dòng "Không có dữ liệu") thì cột chỉ cần vừa tiêu đề.
    const measured = !isStretchable(column)
      ? undefined
      : rows.length === 0
        ? 0
        : cellWidths[column.key]
    // Nội dung rộng hơn khai báo thì nới theo nội dung (trần 360px hoặc độ rộng khai báo) để không bị cắt.
    if (measured !== undefined)
      return Math.max(
        headerMinWidths[column.key] ?? 0,
        Math.min(measured, Math.max(declared, FIT_MAX_WIDTH)),
      )
    return Math.max(minimum, declared)
  }
  const ordered = useMemo(() => {
    const index: DataTableColumn<T>[] = []
    const left: DataTableColumn<T>[] = []
    const middle: DataTableColumn<T>[] = []
    const right: DataTableColumn<T>[] = []
    for (const column of visibleColumns) {
      if (column.dataColumn === 'index') {
        index.push(column)
        continue
      }
      const saved = layout.pins[column.key]
      const pin =
        saved === 'left' || saved === 'right' || saved === false
          ? saved
          : (column.pinned ?? (column.dataColumn === 'actions' ? 'right' : false))
      if (pin === 'left') left.push(column)
      else if (pin === 'right') right.push(column)
      else middle.push(column)
    }
    return [...index, ...left, ...middle, ...right]
  }, [visibleColumns, layout.pins])
  const actualWidth = (column: DataTableColumn<T>) => measuredWidths[column.key] ?? widthFor(column)
  const offsets: Record<string, number> = {}
  let leftWidth = selectionEnabled ? SELECTION_WIDTH : 0
  for (const column of ordered)
    if (pinFor(column) === 'left') {
      offsets[column.key] = leftWidth
      leftWidth += actualWidth(column)
    }
  let rightWidth = 0
  for (const column of [...ordered].reverse())
    if (pinFor(column) === 'right') {
      offsets[column.key] = rightWidth
      rightWidth += actualWidth(column)
    }
  const lastLeft = [...ordered].reverse().find((column) => pinFor(column) === 'left')?.key
  const firstRight = ordered.find((column) => pinFor(column) === 'right')?.key
  const tableWidth = ordered.reduce(
    (sum, column) => sum + widthFor(column),
    selectionEnabled ? SELECTION_WIDTH : 0,
  )
  // STT và Thao tác giữ độ rộng cố định; phần dư chia cho các cột dữ liệu để bảng luôn đầy ngang.
  const stretchableCount = ordered.filter((column) => isStretchable(column)).length
  const stretchAll = stretchableCount === 0
  // Chừa 2px: viền ngoài của bảng (border-collapse) làm bảng rộng hơn tổng cột ~1px, nếu không trừ ra
  // thì bảng nào cũng hiện thanh cuộn ngang dù các cột vừa khít.
  const spare = Math.max(0, viewportWidth - 2 - tableWidth)
  // Cột co vừa nội dung (mã, sinh viên, phòng...) cũng được nới nhẹ (tối đa 24px) cho thoáng, phần còn
  // lại mới chia đều cho các cột giãn được.
  const fitCount = stretchAll
    ? 0
    : ordered.filter((column) => isFitColumn(column) && !isSpecialColumn(column)).length
  const fitExtra = fitCount > 0 ? Math.min(24, spare / (fitCount + stretchableCount)) : 0
  const extraPerColumn =
    ordered.length > 0
      ? (spare - fitExtra * fitCount) / (stretchAll ? ordered.length : stretchableCount)
      : 0
  const displayWidth = (column: DataTableColumn<T>) =>
    widthFor(column) +
    (stretchAll || isStretchable(column)
      ? extraPerColumn
      : isFitColumn(column) && !isSpecialColumn(column)
        ? fitExtra
        : 0)
  const expandedTableWidth =
    tableWidth +
    fitExtra * fitCount +
    extraPerColumn * (stretchAll ? ordered.length : stretchableCount)
  const pinStyle = (column: DataTableColumn<T>): CSSProperties | undefined => {
    const side = pinFor(column)
    return side ? { [side]: offsets[column.key] } : undefined
  }
  const pinClass = (column: DataTableColumn<T>) => {
    const side = pinFor(column)
    return side
      ? `pinned-cell ${side === 'right' ? 'pinned-cell-right' : ''} ${column.key === lastLeft || column.key === firstRight ? 'pinned-cell-edge' : ''}`
      : ''
  }

  const sortedRows = useMemo(() => {
    if (!sort || features?.sorting?.mode === 'server') return rows
    const column = columns.find((item) => item.key === sort.key)
    if (!column) return rows
    const collator = new Intl.Collator(i18n.resolvedLanguage ?? 'vi', {
      numeric: true,
      sensitivity: 'base',
    })
    const value = (row: T) =>
      column.sortValue ? column.sortValue(row) : (row as Record<string, unknown>)[column.key]
    return rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => {
        const result = compareValues(value(a.row), value(b.row), collator)
        return (sort.order === 'asc' ? result : -result) || a.index - b.index
      })
      .map(({ row }) => row)
  }, [rows, columns, sort, features?.sorting?.mode, i18n.resolvedLanguage])
  const canExport =
    reportExport !== false && (auth?.user?.role === 'ADMIN' || auth?.user?.role === 'EMPLOYEE')
  const runExport = useCallback(async () => {
    if (!canExport || isLoading || exportLock.current || isTableExporting(tableId)) return
    exportLock.current = true
    setTableExporting(tableId, true)
    try {
      // Export every declared data column, including columns hidden in the table layout.
      const exportColumns = columns.filter(
        (column) => column.dataColumn !== 'actions' && column.key !== 'actions',
      )
      const loadRows =
        (reportExport ? reportExport.loadRows : undefined) ?? getReportExportSource<T>(tableId)
      if (serverPaginated && !loadRows && (paginationConfig?.totalItems ?? 0) > rows.length) {
        throw new Error('Chưa kết nối nguồn xuất toàn bộ dữ liệu cho bảng này')
      }
      const data = loadRows ? await loadRows() : sortedRows
      if (!data.length) {
        notify?.('Không có dữ liệu để xuất Excel theo bộ lọc hiện tại.', 'warning')
        return
      }
      const { fileName, ...metadata } = getReportExportConfig(
        tableId,
        (reportExport && reportExport.title) || undefined,
        new Date(),
        document.querySelector('h1')?.textContent || undefined,
      )
      await exportTable(data, exportColumns, metadata, fileName)
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không thể xuất báo cáo'
      notify?.(t(message, { defaultValue: message }), 'error')
    } finally {
      exportLock.current = false
      setTableExporting(tableId, false)
    }
  }, [
    canExport,
    notify,
    t,
    isLoading,
    columns,
    reportExport,
    tableId,
    serverPaginated,
    paginationConfig,
    rows.length,
    sortedRows,
  ])
  useEffect(() => {
    const exportRequested = (event: Event) => {
      if ((event as CustomEvent<string>).detail === tableId) void runExport()
    }
    window.addEventListener('table-export', exportRequested)
    return () => window.removeEventListener('table-export', exportRequested)
  }, [tableId, runExport])

  const totalItems = paginationConfig?.totalItems ?? sortedRows.length
  const visibleRows =
    paginationConfig && !serverPaginated
      ? sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
      : sortedRows
  const showLoadingPlaceholder = isLoading && visibleRows.length === 0
  // Đo độ rộng tự nhiên (không xuống dòng) của nội dung các cột mã sau mỗi lần dữ liệu trang đổi.
  useLayoutEffect(() => {
    const body = tbodyRef.current
    // Bảng đang ẩn (giao diện mobile) thì chưa đo, đo lại khi bảng hiện ra (viewportWidth đổi).
    if (!enabledLayout || !body || body.getBoundingClientRect().width === 0) return
    const next: Record<string, number> = {}
    const all: Record<string, number> = {}
    const contents = [...body.querySelectorAll<HTMLElement>('[data-measure]')]
    // Đặt max-content cho tất cả rồi mới đọc: chỉ tính bố cục một lần thay vì mỗi ô một lần.
    const previousWidths = contents.map((content) => content.style.width)
    for (const content of contents) content.style.width = 'max-content'
    contents.forEach((content) => {
      const cell = content.parentElement as HTMLElement
      const style = getComputedStyle(cell)
      const width = Math.ceil(
        content.getBoundingClientRect().width +
          parseFloat(style.paddingLeft) +
          parseFloat(style.paddingRight) +
          2,
      )
      const key = content.dataset.measure as string
      // Ô cho xuống dòng (ghi chú, tiêu đề dài) thì giữ độ rộng khai báo, không đo theo một dòng dài.
      if (style.whiteSpace === 'nowrap') all[key] = Math.max(all[key] ?? 0, width)
      if (content.dataset.fitContent) next[key] = Math.max(next[key] ?? 0, width)
    })
    contents.forEach((content, index) => (content.style.width = previousWidths[index]))
    const same = (a: Record<string, number>, b: Record<string, number>) =>
      Object.keys(a).length === Object.keys(b).length &&
      Object.entries(a).every(([key, width]) => b[key] === width)
    setContentWidths((previous) => (same(next, previous) ? previous : next))
    setCellWidths((previous) => (same(all, previous) ? previous : all))
  }, [enabledLayout, visibleRows, ordered, viewportWidth, i18n.resolvedLanguage])
  const selectableRows = selectionEnabled
    ? visibleRows.filter((row) => features?.selection?.isRowSelectable?.(row) !== false)
    : []
  const selectedOnPage = selectableRows.filter((row) =>
    selectedKeys.includes(getRowKey(row)),
  ).length

  useEffect(() => {
    if (!enabledLayout || !viewportRef.current) return
    const viewport = viewportRef.current
    const observer = new ResizeObserver(() => {
      setViewportWidth(viewport.clientWidth)
      setHeaderMinWidths((previous) => {
        const next: Record<string, number> = {}
        for (const column of ordered) {
          const cell = headerRefs.current[column.key]
          const label = cell?.querySelector<HTMLElement>('[data-table-header-label]')
          if (!cell || !label) continue
          const style = getComputedStyle(cell)
          const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
          // Reserve both sides of the centered label for the menu, plus sorting space.
          next[column.key] = Math.ceil(
            label.getBoundingClientRect().width +
              padding +
              // Cột mã chỉ chừa chỗ menu một bên để cột hẹp vừa nhãn; cột khác chừa hai bên để nhãn ở giữa.
              (cell.dataset.headerMenu === 'true'
                ? cell.dataset.headerFit === 'true'
                  ? 16
                  : 32
                : 0) +
              // Chỉ chừa chỗ mũi tên sắp xếp cho cột đang được sắp xếp.
              (cell.dataset.headerSortable === 'true' && cell.dataset.headerSorted === 'true'
                ? 18
                : 0) +
              2,
          )
        }
        return Object.keys(next).length === Object.keys(previous).length &&
          Object.entries(next).every(([key, width]) => previous[key] === width)
          ? previous
          : next
      })
      setMeasuredWidths((previous) => {
        const next = { ...previous }
        let changed = false
        for (const [key, cell] of Object.entries(headerRefs.current)) {
          if (!cell) continue
          const width = Math.round(cell.getBoundingClientRect().width)
          if (width > 0 && next[key] !== width) {
            next[key] = width
            changed = true
          }
        }
        return changed ? next : previous
      })
    })
    observer.observe(viewport)
    for (const cell of Object.values(headerRefs.current)) {
      if (!cell) continue
      observer.observe(cell)
      const label = cell.querySelector('[data-table-header-label]')
      if (label) observer.observe(label)
    }
    return () => observer.disconnect()
  }, [enabledLayout, ordered, sort, sortingEnabled, serverPaginatedTable, columnTools])
  useEffect(() => {
    if (!storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(layout))
    } catch {
      /* Storage is optional. */
    }
  }, [storageKey, layout])
  const closeMenu = useCallback(() => setOpenMenu(null), [])

  const setWidth = (column: DataTableColumn<T>, width: number) => {
    const minimum = Math.max(px(column.minWidth) ?? 64, headerMinWidths[column.key] ?? 0)
    const maximum = Math.max(minimum, column.maxWidth ?? 800)
    setLayout((previous) => ({
      ...previous,
      widths: {
        ...previous.widths,
        [column.key]: Math.round(Math.min(maximum, Math.max(minimum, width))),
      },
    }))
  }
  const setPin = (column: DataTableColumn<T>, side: PinSide) => {
    const pinnedWidth =
      leftWidth +
      rightWidth -
      (pinFor(column) ? actualWidth(column) : 0) +
      (side ? actualWidth(column) : 0)
    if (side && viewportWidth > 0 && pinnedWidth > viewportWidth * 0.75) return
    setLayout((previous) => ({ ...previous, pins: { ...previous.pins, [column.key]: side } }))
    setOpenMenu(null)
  }
  const canPinSide = (column: DataTableColumn<T>, side: PinSide) =>
    !side ||
    pinFor(column) === side ||
    viewportWidth === 0 ||
    leftWidth + rightWidth - (pinFor(column) ? actualWidth(column) : 0) + actualWidth(column) <=
      viewportWidth * 0.75
  const updateSelection = (keys: (string | number)[]) => {
    setInternalSelected(keys)
    features?.selection?.onChange?.(keys)
  }
  const clearPageSelection = () => {
    if (selectionEnabled && !features?.selection?.preserveOnPageChange) updateSelection([])
  }
  const changePage = (page: number) => {
    setInternalPage(page)
    paginationConfig?.onPageChange?.(page)
    clearPageSelection()
  }
  const changePageSize = (size: number) => {
    setInternalPageSize(size)
    setInternalPage(1)
    paginationConfig?.onPageSizeChange?.(size)
    clearPageSelection()
  }
  const toggleRow = (row: T) => {
    if (features?.selection?.isRowSelectable?.(row) === false) return
    const key = getRowKey(row)
    updateSelection(
      features?.selection?.type === 'radio'
        ? [key]
        : selectedKeys.includes(key)
          ? selectedKeys.filter((item) => item !== key)
          : [...selectedKeys, key],
    )
  }
  const togglePage = () => {
    const keys = selectableRows.map(getRowKey)
    updateSelection(
      selectedOnPage === keys.length
        ? selectedKeys.filter((key) => !keys.includes(key))
        : [...new Set([...selectedKeys, ...keys])],
    )
  }
  const changeSort = (column: DataTableColumn<T>) => {
    const key = features?.sorting?.mode === 'server' ? (column.sortKey ?? column.key) : column.key
    const next: DataTableSort =
      sort?.key !== key
        ? { key, order: 'asc' }
        : sort.order === 'asc'
          ? { key, order: 'desc' }
          : null
    setInternalSort(next)
    features?.sorting?.onChange?.(next)
    setInternalPage(1)
    if (features?.sorting?.mode !== 'server') paginationConfig?.onPageChange?.(1)
  }
  const clearSort = () => {
    setInternalSort(null)
    features?.sorting?.onChange?.(null)
    setInternalPage(1)
    if (features?.sorting?.mode !== 'server') paginationConfig?.onPageChange?.(1)
  }
  const canPin = (column: DataTableColumn<T>) =>
    !isSpecialColumn(column) &&
    column.pinnable !== false &&
    (column.pinnable === true || pinningEnabled)
  const canHide = (column: DataTableColumn<T>) =>
    columnTools &&
    !isSpecialColumn(column) &&
    visibleColumns.filter((item) => !isSpecialColumn(item)).length > 2
  const hasColumnMenu = (column: DataTableColumn<T>) =>
    enabledLayout && !isSpecialColumn(column) && column.showColumnMenu !== false
  const canResize = (column: DataTableColumn<T>) =>
    !isSpecialColumn(column) &&
    column.resizable !== false &&
    (column.resizable === true || resizingEnabled)
  const canSort = (column: DataTableColumn<T>) =>
    !isSpecialColumn(column) &&
    column.sortable !== false &&
    (column.sortable === true || sortingEnabled) &&
    (features?.sorting?.mode === 'server'
      ? Boolean(column.sortKey)
      : Boolean(column.sortValue || (rows[0] && column.key in Object(rows[0]))))
  const startResize = (event: ReactPointerEvent<HTMLSpanElement>, column: DataTableColumn<T>) => {
    event.preventDefault()
    event.stopPropagation()
    const x = event.clientX
    const width = widthFor(column)
    const move = (next: PointerEvent) => setWidth(column, width + next.clientX - x)
    const finish = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', finish)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', finish, { once: true })
  }
  const mobileSortColumns = ordered.filter(canSort)
  const mobileColumns = columns.filter(
    (column) =>
      !column.hideOnCard && column.dataColumn !== 'index' && column.dataColumn !== 'actions',
  )
  // Cột thao tác hiện ở góc phải card thay vì thành một dòng "nhãn: giá trị".
  const mobileActionsColumn = columns.find(
    (column) => column.dataColumn === 'actions' && !column.hideOnCard,
  )
  const mobileTitleColumn =
    mobileColumns.find((column) => column.mobileRole === 'title') ??
    mobileColumns.find((column) => column.key === 'student' || column.key === 'fullName') ??
    mobileColumns[0]
  const mobileSubtitleColumn = mobileColumns.find((column) => column.mobileRole === 'subtitle')
  const mobileDetailColumns = mobileColumns
    .filter((column) => column !== mobileTitleColumn && column !== mobileSubtitleColumn)
    .sort(
      (a, b) =>
        (a.mobileOrder ?? Number.MAX_SAFE_INTEGER) - (b.mobileOrder ?? Number.MAX_SAFE_INTEGER),
    )
  const indexColumn = columns.find((column) => column.dataColumn === 'index')
  const rowIndex = (index: number) =>
    paginationConfig && !serverPaginated ? (currentPage - 1) * pageSize + index : index

  return (
    <div
      className={`relative flex flex-none flex-col overflow-visible md:min-h-0 md:flex-1 md:overflow-hidden ${className}`}
    >
      {showLoadingPlaceholder && loadingVariant === 'skeleton' && (
        <span role="status" className="sr-only">
          {loadingContent ?? t('common.loading')}
        </span>
      )}
      {selectionEnabled &&
        features?.selection?.showToolbar !== false &&
        selectedKeys.length > 0 && (
          <div className="border-app-border shrink-0 border-b px-3 py-2">
            <DataTableSelectionToolbar
              selectedKeys={selectedKeys}
              onClear={() => updateSelection([])}
              actions={features?.selection?.actions}
            />
          </div>
        )}
      <div
        ref={viewportRef}
        className={`app-scrollbar overflow-visible md:min-h-0 md:flex-1 md:overflow-auto`}
      >
        <table
          className={`sticky-head hidden border-collapse whitespace-nowrap text-[13px] md:table ${enabledLayout ? '' : 'w-full'}`}
          style={
            enabledLayout
              ? { width: expandedTableWidth, tableLayout: 'fixed' }
              : {
                  tableLayout,
                  // Giữ tối thiểu bằng vùng chứa: inline `minWidth` không được đè mất `min-w-full`.
                  minWidth:
                    minWidth === undefined
                      ? undefined
                      : `max(100%, ${typeof minWidth === 'number' ? `${minWidth}px` : minWidth})`,
                }
          }
        >
          <colgroup>
            {selectionEnabled && <col style={{ width: SELECTION_WIDTH }} />}
            {ordered.map((column) => (
              <col
                key={column.key}
                style={{
                  width: enabledLayout
                    ? displayWidth(column)
                    : isIndexColumn(column)
                      ? widthFor(column)
                      : // Bảng tự co giãn: cột mã/Thao tác đặt 1% để co vừa nội dung. Các cột còn lại không
                        // khoá độ rộng (width khai báo chỉ là tối thiểu, đặt ở ô tiêu đề) để phần dư được
                        // chia theo nội dung, không dồn hết vào một cột.
                        isFitColumn(column) || isSpecialColumn(column)
                        ? '1%'
                        : undefined,
                  minWidth: enabledLayout ? widthFor(column) : column.minWidth,
                }}
              />
            ))}
          </colgroup>
          <thead className="table-head text-app-muted">
            <tr>
              {selectionEnabled && (
                <th
                  className="pinned-cell px-2 py-2.5 text-center"
                  style={{ left: 0, width: SELECTION_WIDTH }}
                >
                  {features?.selection?.type === 'checkbox' && (
                    <input
                      type="checkbox"
                      aria-label={t('dataTable.selectPage')}
                      checked={
                        selectableRows.length > 0 && selectedOnPage === selectableRows.length
                      }
                      disabled={selectableRows.length === 0}
                      ref={(node) => {
                        if (node)
                          node.indeterminate =
                            selectedOnPage > 0 && selectedOnPage < selectableRows.length
                      }}
                      onChange={togglePage}
                    />
                  )}
                </th>
              )}
              {ordered.map((column) => (
                <th
                  key={column.key}
                  ref={(node) => {
                    headerRefs.current[column.key] = node
                  }}
                  style={
                    enabledLayout || isIndexColumn(column)
                      ? pinStyle(column)
                      : {
                          ...pinStyle(column),
                          // Cột ngắn (phòng, giường, mã) chỉ cần đủ thoáng; cột khác giữ độ rộng khai báo làm tối thiểu.
                          minWidth: isFitColumn(column) ? 64 : (column.width ?? column.minWidth),
                        }
                  }
                  data-header-menu={hasColumnMenu(column)}
                  data-header-fit={isFitColumn(column)}
                  data-header-sorted={
                    sort?.key ===
                    (features?.sorting?.mode === 'server' ? column.sortKey : column.key)
                  }
                  data-header-sortable={canSort(column)}
                  aria-sort={
                    canSort(column) &&
                    sort?.key ===
                      (features?.sorting?.mode === 'server' ? column.sortKey : column.key)
                      ? sort?.order === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                  className={`group ${isIndexColumn(column) ? 'px-1' : 'px-3'} py-2.5 font-semibold text-center ${pinClass(column)} ${column.headerClassName ?? ''}`}
                >
                  <div
                    className={`relative flex items-center justify-center ${hasColumnMenu(column) ? (isFitColumn(column) ? 'pr-4' : 'px-4') : ''}`}
                  >
                    {canSort(column) ? (
                      <button
                        type="button"
                        className="inline-flex shrink-0 items-center justify-center gap-1 text-inherit hover:text-primary"
                        onClick={() => changeSort(column)}
                        title={t('dataTable.sort')}
                      >
                        <span data-table-header-label className="w-max shrink-0 whitespace-nowrap">
                          {column.header}
                        </span>
                        {sort?.key ===
                        (features?.sorting?.mode === 'server' ? column.sortKey : column.key) ? (
                          sort?.order === 'asc' ? (
                            <ArrowUp size={14} />
                          ) : (
                            <ArrowDown size={14} />
                          )
                        ) : null}
                      </button>
                    ) : (
                      <span data-table-header-label className="w-max shrink-0 whitespace-nowrap">
                        {column.header}
                      </span>
                    )}
                    {hasColumnMenu(column) && (
                      <div className="absolute top-1/2 -right-2 -translate-y-1/2">
                        <button
                          type="button"
                          className={`column-menu-trigger text-app-muted rounded p-0.5 hover:bg-secondary/20 focus:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 ${openMenu === column.key ? 'opacity-100' : 'opacity-0'}`}
                          aria-label={t('dataTable.columnMenu', { column: String(column.header) })}
                          aria-expanded={openMenu === column.key}
                          onClick={(event) => {
                            setMenuAnchor(event.currentTarget)
                            setOpenMenu(openMenu === column.key ? null : column.key)
                          }}
                        >
                          <MoreVertical size={15} />
                        </button>
                        <FloatingLayer
                          anchor={menuAnchor}
                          open={openMenu === column.key}
                          onClose={closeMenu}
                          role="menu"
                          className="column-menu w-56 p-1.5 text-[13px] font-normal"
                        >
                          {canPin(column) &&
                            (['left', 'right', false] as const).map((side) => {
                              const active = pinFor(column) === side
                              const Icon =
                                side === 'left' ? ArrowLeft : side === 'right' ? ArrowRight : PinOff
                              return (
                                <button
                                  key={String(side)}
                                  type="button"
                                  className={`group/menu-item flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left font-normal transition-colors hover:bg-secondary/20 hover:text-primary focus-visible:bg-secondary/20 focus-visible:text-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${active ? 'bg-secondary/20 text-primary' : 'text-app'}`}
                                  disabled={!canPinSide(column, side)}
                                  title={
                                    !canPinSide(column, side) ? t('dataTable.pinLimit') : undefined
                                  }
                                  aria-pressed={active}
                                  onClick={() => setPin(column, side)}
                                >
                                  <span
                                    className={`flex size-6 shrink-0 items-center justify-center rounded-md group-hover/menu-item:bg-primary/10 group-focus-visible/menu-item:bg-primary/10 ${active ? 'bg-primary/10' : 'bg-surface-muted'}`}
                                  >
                                    <Icon size={15} aria-hidden="true" />
                                  </span>
                                  <span>
                                    {side === 'left'
                                      ? t('dataTable.pinLeft')
                                      : side === 'right'
                                        ? t('dataTable.pinRight')
                                        : t('dataTable.unpin')}
                                  </span>
                                </button>
                              )
                            })}
                          {canPin(column) && canResize(column) && (
                            <div className="border-app-border my-1 border-t" />
                          )}
                          {canHide(column) && (
                            <button
                              type="button"
                              className="group/menu-item text-app flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left font-normal transition-colors hover:bg-secondary/20 hover:text-primary focus-visible:bg-secondary/20 focus-visible:text-primary focus-visible:outline-none"
                              onClick={() => {
                                setLayout((previous) => ({
                                  ...previous,
                                  hidden: { ...previous.hidden, [column.key]: true },
                                }))
                                setOpenMenu(null)
                              }}
                            >
                              <span className="bg-surface-muted flex size-6 shrink-0 items-center justify-center rounded-md group-hover/menu-item:bg-primary/10 group-focus-visible/menu-item:bg-primary/10">
                                <EyeOff size={15} aria-hidden="true" />
                              </span>
                              <span>{t('dataTable.hideColumn')}</span>
                            </button>
                          )}
                          {hiddenCount > 0 && (
                            <button
                              type="button"
                              className="group/menu-item text-app flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left font-normal transition-colors hover:bg-secondary/20 hover:text-primary focus-visible:bg-secondary/20 focus-visible:text-primary focus-visible:outline-none"
                              onClick={() => {
                                setLayout((previous) => ({ ...previous, hidden: {} }))
                                setOpenMenu(null)
                              }}
                            >
                              <span className="bg-surface-muted flex size-6 shrink-0 items-center justify-center rounded-md group-hover/menu-item:bg-primary/10 group-focus-visible/menu-item:bg-primary/10">
                                <Columns3 size={15} aria-hidden="true" />
                              </span>
                              <span>{t('dataTable.showAllColumns', { count: hiddenCount })}</span>
                            </button>
                          )}
                          {(canHide(column) || hiddenCount > 0) && (
                            <div className="border-app-border my-1 border-t" />
                          )}
                          {canResize(column) && (
                            <button
                              type="button"
                              className="group/menu-item text-app flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left font-normal transition-colors hover:bg-secondary/20 hover:text-primary focus-visible:bg-secondary/20 focus-visible:text-primary focus-visible:outline-none"
                              onClick={() => {
                                setLayout((previous) => {
                                  const widths = { ...previous.widths }
                                  delete widths[column.key]
                                  return { ...previous, widths }
                                })
                                setOpenMenu(null)
                              }}
                            >
                              <span className="bg-surface-muted flex size-6 shrink-0 items-center justify-center rounded-md group-hover/menu-item:bg-primary/10 group-focus-visible/menu-item:bg-primary/10">
                                <MoveHorizontal size={15} aria-hidden="true" />
                              </span>
                              <span>{t('dataTable.resetWidth')}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="group/menu-item text-app flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left font-normal transition-colors hover:bg-secondary/20 hover:text-primary focus-visible:bg-secondary/20 focus-visible:text-primary focus-visible:outline-none"
                            onClick={() => {
                              setLayout(emptyLayout())
                              setOpenMenu(null)
                            }}
                          >
                            <span className="bg-surface-muted flex size-6 shrink-0 items-center justify-center rounded-md group-hover/menu-item:bg-primary/10 group-focus-visible/menu-item:bg-primary/10">
                              <Settings size={15} aria-hidden="true" />
                            </span>
                            <span>{t('dataTable.resetLayout')}</span>
                          </button>
                        </FloatingLayer>
                      </div>
                    )}
                  </div>
                  {canResize(column) && (
                    <span
                      role="separator"
                      tabIndex={0}
                      aria-label={t('dataTable.resizeColumn', { column: String(column.header) })}
                      aria-orientation="vertical"
                      className="absolute top-0 right-0 h-full w-2 cursor-col-resize touch-none hover:bg-secondary/30"
                      onPointerDown={(event) => startResize(event, column)}
                      onKeyDown={(event) => {
                        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                          event.preventDefault()
                          setWidth(
                            column,
                            widthFor(column) + (event.key === 'ArrowRight' ? 10 : -10),
                          )
                        }
                      }}
                    />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={tbodyRef}>
            {showLoadingPlaceholder && loadingVariant === 'skeleton' ? (
              <SkeletonTableRows columns={ordered.length + Number(selectionEnabled)} />
            ) : showLoadingPlaceholder ? (
              <tr>
                <td colSpan={ordered.length + Number(selectionEnabled)} className="p-0">
                  <LoadingOverlay title={loadingContent} />
                </td>
              </tr>
            ) : visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={ordered.length + Number(selectionEnabled)}
                  className="text-app-muted px-3 py-12 text-center"
                >
                  {emptyContent ?? t('common.noData')}
                </td>
              </tr>
            ) : (
              visibleRows.map((row, index) => {
                const key = getRowKey(row)
                const selected =
                  (selectionEnabled && selectedKeys.includes(key)) ||
                  (isRowSelected?.(row) ?? false)
                const customRowClass =
                  typeof rowClassName === 'function' ? rowClassName(row) : rowClassName
                return (
                  <tr
                    key={key}
                    data-selected={selected || undefined}
                    onClick={(event) => {
                      if (
                        event.target instanceof Element &&
                        event.target.closest(
                          'button, a, input, select, textarea, [role="menuitem"]',
                        )
                      )
                        return
                      if (selectOnRowClick) toggleRow(row)
                      else onRowClick?.(row)
                    }}
                    className={`${onRowClick || (selectOnRowClick && features?.selection?.isRowSelectable?.(row) !== false) ? 'cursor-pointer' : ''} ${customRowClass}`}
                  >
                    {selectionEnabled && (
                      <td
                        className="pinned-cell px-2 py-2.5 text-center"
                        style={{ left: 0, width: SELECTION_WIDTH }}
                      >
                        <input
                          type={features?.selection?.type}
                          name={
                            features?.selection?.type === 'radio'
                              ? `selection-${tableId ?? 'table'}`
                              : undefined
                          }
                          aria-label={t('dataTable.selectRow', { row: String(index + 1) })}
                          checked={selectedKeys.includes(key)}
                          disabled={features?.selection?.isRowSelectable?.(row) === false}
                          onClick={(event) => event.stopPropagation()}
                          onChange={() => toggleRow(row)}
                        />
                      </td>
                    )}
                    {ordered.map((column) => (
                      <td
                        key={column.key}
                        data-column={column.dataColumn}
                        style={pinStyle(column)}
                        className={`${isIndexColumn(column) ? 'px-1' : 'px-3'} py-2.5 ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'} ${pinClass(column)} ${column.cellClassName ?? ''}`}
                      >
                        {/* py-px: chừa chỗ cho viền ngoài (ring/shadow) của badge, tránh bị overflow cắt trên dưới. */}
                        <div
                          data-fit-content={isFitColumn(column) ? column.key : undefined}
                          data-measure={column.key}
                          className={
                            enabledLayout ? '-my-px overflow-hidden py-px text-ellipsis' : undefined
                          }
                        >
                          {column.render(
                            row,
                            paginationConfig && !serverPaginated
                              ? (currentPage - 1) * pageSize + index
                              : index,
                          )}
                        </div>
                      </td>
                    ))}
                  </tr>
                )
              })
            )}
          </tbody>
          {summaryRow && visibleRows.length > 0 && (
            <tfoot className="table-head text-app sticky bottom-0 z-10 font-semibold">
              <tr>
                {selectionEnabled && <td className="pinned-cell px-2 py-2.5" style={{ left: 0 }} />}
                {ordered.map((column) => (
                  <td
                    key={column.key}
                    data-column={column.dataColumn}
                    style={pinStyle(column)}
                    className={`${isIndexColumn(column) ? 'px-1' : 'px-3'} py-2.5 ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : 'text-left'} ${pinClass(column)}`}
                  >
                    {summaryRow[column.key] ?? null}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
        <div className="w-full space-y-2 p-2 md:hidden">
          {mobileSortColumns.length > 0 && (
            <div className="border-app-border bg-surface flex items-center gap-2 rounded-lg border p-2">
              <label
                htmlFor={`mobile-sort-${tableId ?? 'table'}`}
                className="text-app-muted shrink-0"
              >
                {t('dataTable.mobileSort')}
              </label>
              <select
                id={`mobile-sort-${tableId ?? 'table'}`}
                className="border-app-border bg-surface text-app min-w-0 flex-1 rounded border px-2 py-1"
                value={sort?.key ?? ''}
                onChange={(event) => {
                  const column = mobileSortColumns.find(
                    (item) =>
                      (features?.sorting?.mode === 'server' ? item.sortKey : item.key) ===
                      event.target.value,
                  )
                  if (column) changeSort(column)
                  else clearSort()
                }}
              >
                <option value="">{t('dataTable.noSort')}</option>
                {mobileSortColumns.map((column) => (
                  <option
                    key={column.key}
                    value={features?.sorting?.mode === 'server' ? column.sortKey : column.key}
                  >
                    {typeof column.header === 'string' ? column.header : column.key}
                  </option>
                ))}
              </select>
              {sort && (
                <button
                  type="button"
                  className="border-app-border text-app rounded border p-1.5"
                  aria-label={t('dataTable.toggleSortDirection')}
                  onClick={() => {
                    const column = mobileSortColumns.find(
                      (item) =>
                        (features?.sorting?.mode === 'server' ? item.sortKey : item.key) ===
                        sort.key,
                    )
                    if (column) changeSort(column)
                  }}
                >
                  {sort.order === 'asc' ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                </button>
              )}
            </div>
          )}
          {showLoadingPlaceholder && loadingVariant === 'skeleton' ? (
            <SkeletonMobileCards />
          ) : showLoadingPlaceholder ? (
            <LoadingOverlay title={loadingContent} />
          ) : visibleRows.length === 0 ? (
            <div className="text-app-muted py-10 text-center">
              {emptyContent ?? t('common.noData')}
            </div>
          ) : (
            visibleRows.map((row, index) => {
              const key = getRowKey(row)
              const selected =
                (selectionEnabled && selectedKeys.includes(key)) || (isRowSelected?.(row) ?? false)
              const customRowClass =
                typeof rowClassName === 'function' ? rowClassName(row) : rowClassName
              return (
                <article
                  key={key}
                  data-selected={selected || undefined}
                  className={`border-app-border bg-surface w-full min-w-0 rounded-xl border ${renderCard ? 'p-3' : 'p-2'} ${selected ? `bg-secondary/20 ${renderCard ? 'border-primary' : ''}` : ''} ${onRowClick || (selectOnRowClick && features?.selection?.isRowSelectable?.(row) !== false) ? 'cursor-pointer' : ''} ${customRowClass}`}
                  onClick={(event) => {
                    if (
                      event.target instanceof Element &&
                      event.target.closest('button, a, input, select, textarea, [role="menuitem"]')
                    )
                      return
                    if (selectOnRowClick) toggleRow(row)
                    else onRowClick?.(row)
                  }}
                >
                  {renderCard ? (
                    renderCard(row, rowIndex(index))
                  ) : (
                    <>
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0">
                          {mobileTitleColumn && (
                            <div className="text-app break-words font-semibold">
                              {mobileTitleColumn.render(row, rowIndex(index))}
                            </div>
                          )}
                          {(indexColumn || mobileSubtitleColumn) && (
                            <div className="text-app-muted mt-0.5 flex flex-wrap items-center gap-x-2">
                              {indexColumn && (
                                <span>#{indexColumn.render(row, rowIndex(index))}</span>
                              )}
                              {mobileSubtitleColumn && (
                                <span className="break-all">
                                  {mobileSubtitleColumn.render(row, rowIndex(index))}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        {mobileActionsColumn && (
                          <div className="shrink-0">
                            {mobileActionsColumn.render(row, rowIndex(index))}
                          </div>
                        )}
                        {selectionEnabled && (
                          <input
                            type={features?.selection?.type}
                            name={
                              features?.selection?.type === 'radio'
                                ? `selection-mobile-${tableId ?? 'table'}`
                                : undefined
                            }
                            aria-label={t('dataTable.selectRow', { row: String(index + 1) })}
                            checked={selectedKeys.includes(key)}
                            disabled={features?.selection?.isRowSelectable?.(row) === false}
                            onClick={(event) => event.stopPropagation()}
                            onChange={() => toggleRow(row)}
                          />
                        )}
                      </div>
                      <dl
                        className={`mt-2 grid min-w-0 gap-y-2 ${mobileGridColumns === 3 ? 'grid-cols-3 gap-x-2' : 'grid-cols-2 gap-x-3'}`}
                      >
                        {mobileDetailColumns.map((column) => (
                          <div
                            key={column.key}
                            className={`min-w-0 ${column.mobileSpan === 3 && mobileGridColumns === 3 ? 'col-span-3' : column.mobileSpan === 2 ? 'col-span-2' : ''}`}
                          >
                            <dt className="text-app-muted break-words">{column.header}</dt>
                            <dd className="text-app min-w-0 break-words font-medium">
                              {column.render(row, rowIndex(index))}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      {onRowClick && mobileRowActionLabel && (
                        <button
                          type="button"
                          className="border-app-border text-primary mt-2 flex w-full items-center justify-center gap-2 border-t pt-2 font-medium"
                          onClick={(event) => {
                            event.stopPropagation()
                            onRowClick(row)
                          }}
                        >
                          <Eye size={16} />
                          {mobileRowActionLabel}
                        </button>
                      )}
                    </>
                  )}
                </article>
              )
            })
          )}
          {summaryRow && visibleRows.length > 0 && (
            <dl className="border-app-border bg-surface-muted grid grid-cols-2 gap-x-3 gap-y-2 rounded-xl border p-2">
              {columns
                .filter((column) => summaryRow[column.key] != null)
                .map((column) => (
                  <div key={column.key} className="min-w-0">
                    <dt className="text-app-muted break-words">{column.header}</dt>
                    <dd className="text-app min-w-0 break-words font-semibold">
                      {summaryRow[column.key]}
                    </dd>
                  </div>
                ))}
            </dl>
          )}
        </div>
      </div>
      {isLoading && !showLoadingPlaceholder && (
        <LoadingOverlay mode="overlay" title={loadingContent} />
      )}
      {paginationConfig && (
        <div className="border-app-border shrink-0 border-t px-2 py-2 md:px-3 md:py-3">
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
