import {
  ArrowRightLeft,
  Clock3,
  Cpu,
  DoorOpen,
  LogOut,
  Receipt,
  Search,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useDebounce } from '../../../common/hooks/useDebounce'
import type { SidebarNavigationItem } from '../../../common/types'
import { formatAmount } from '../../../common/utils/money'
import {
  globalSearchApi,
  type GlobalSearchResponse,
  type GlobalSearchType,
} from '../api/global-search.api'
import {
  flattenPages,
  itemPath,
  normalizeText,
  recentSearches,
  statusTone,
  viewAllPath,
} from '../utils/global-search.utils'
import './global-search.css'

const MIN_CHARS = 2
const PAGE_LIMIT = 5

const GROUP_ICON: Record<GlobalSearchType, LucideIcon> = {
  students: Users,
  rooms: DoorOpen,
  receivables: Receipt,
  roomTransfers: ArrowRightLeft,
  roomCheckouts: LogOut,
  maintenance: Wrench,
  iotDevices: Cpu,
}

/** Một dòng chọn được trong danh sách (để đi bằng phím mũi tên). */
type Entry = {
  key: string
  group: string
  icon: LucideIcon
  title: string
  subtitle?: string
  status?: string | null
  amount?: number | null
  path: string
  viewAll?: boolean
}

/**
 * Ô tìm kiếm nhanh trên thanh đầu trang (Ctrl + K): tìm trang trong menu ngay trên trình duyệt và
 * tìm sinh viên, phòng, khoản thu, yêu cầu, thiết bị qua API; chọn một dòng là mở tới nơi đó.
 */
export function GlobalSearch({ navigation }: { navigation: SidebarNavigationItem[] }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState(() => recentSearches.read())
  const [result, setResult] = useState<GlobalSearchResponse | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const keyword = useDebounce(query.trim(), 300)
  const searchable = keyword.length >= MIN_CHARS
  // Đang tải = đã có từ khóa hợp lệ nhưng kết quả hiện có là của từ khóa khác.
  const loading = searchable && result?.keyword !== keyword && failed !== keyword

  useEffect(() => {
    if (!searchable) return
    const controller = new AbortController()
    globalSearchApi
      .search(keyword, controller.signal)
      .then((data) => {
        setResult({ ...data, keyword })
        setFailed(null)
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(keyword)
      })
    return () => controller.abort()
  }, [keyword, searchable])

  // Ctrl/⌘ + K ở bất kỳ đâu để mở ô tìm kiếm.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Bấm ra ngoài thì đóng.
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  const pages = useMemo(() => flattenPages(navigation), [navigation])
  const entries = useMemo<Entry[]>(() => {
    const term = normalizeText(query)
    if (term.length < MIN_CHARS) return []
    const pageEntries: Entry[] = pages
      .filter(({ item, parent }) =>
        normalizeText(`${t(item.labelKey)} ${parent ? t(parent.labelKey) : ''}`).includes(term),
      )
      .slice(0, PAGE_LIMIT)
      .map(({ item, parent }) => ({
        key: `page:${item.id}`,
        group: t('globalSearch.groups.pages'),
        icon: item.icon,
        title: t(item.labelKey),
        subtitle: parent ? t(parent.labelKey) : undefined,
        path: item.path,
      }))
    const dataEntries: Entry[] =
      result && result.keyword === keyword
        ? result.groups.flatMap((group) => {
            const label = t(`globalSearch.groups.${group.type}`)
            const rows: Entry[] = group.items.map((item) => ({
              key: `${group.type}:${item.id}`,
              group: label,
              icon: GROUP_ICON[group.type],
              title: item.title,
              subtitle: item.subtitle ?? undefined,
              status: item.status,
              amount: item.amount,
              path: itemPath(group.type, item),
            }))
            if (group.total > group.items.length)
              rows.push({
                key: `${group.type}:all`,
                group: label,
                icon: GROUP_ICON[group.type],
                title: t('globalSearch.viewAll', { count: group.total }),
                path: viewAllPath(group.type, keyword),
                viewAll: true,
              })
            return rows
          })
        : []
    return [...pageEntries, ...dataEntries]
  }, [query, pages, result, keyword, t])

  const showRecent = open && query.trim().length === 0 && recent.length > 0
  const activeIndex = Math.min(active, Math.max(entries.length - 1, 0))

  const choose = (entry: Entry) => {
    if (query.trim().length >= MIN_CHARS) setRecent(recentSearches.add(query.trim()))
    setOpen(false)
    inputRef.current?.blur()
    void navigate(entry.path)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      if (query) setQuery('')
      else {
        setOpen(false)
        inputRef.current?.blur()
      }
      return
    }
    if (!entries.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((activeIndex + step + entries.length) % entries.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      choose(entries[activeIndex])
    }
  }

  // Cuộn dòng đang chọn vào tầm nhìn khi đi bằng phím.
  useEffect(() => {
    rootRef.current
      ?.querySelector(`[data-entry-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex])

  const typed = query.trim()
  const showPanel = open && (showRecent || typed.length > 0)

  return (
    <div ref={rootRef} className="global-search relative hidden max-w-md flex-1 sm:block">
      <div className="focus-group bg-surface flex items-center rounded-full px-3">
        <Search className="text-app-muted shrink-0" size={18} />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="global-search-results"
          aria-autocomplete="list"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="text-app w-full border-0 bg-transparent px-2 py-2 text-sm outline-none"
          placeholder={t('globalSearch.placeholder')}
        />
        {query ? (
          <button
            type="button"
            aria-label={t('globalSearch.clear')}
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            className="text-app-muted hover:text-app shrink-0 rounded-full p-1"
          >
            <X size={15} />
          </button>
        ) : (
          <kbd className="global-search-kbd hidden shrink-0 lg:inline-flex">Ctrl K</kbd>
        )}
      </div>

      {showPanel && (
        <div id="global-search-results" role="listbox" className="global-search-panel">
          {showRecent ? (
            <>
              <div className="global-search-head">
                <span>{t('globalSearch.recent')}</span>
                <button type="button" onClick={() => setRecent(recentSearches.clear())}>
                  {t('globalSearch.clearRecent')}
                </button>
              </div>
              {recent.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="global-search-item"
                  onClick={() => {
                    setQuery(item)
                    setActive(0)
                    inputRef.current?.focus()
                  }}
                >
                  <span className="global-search-icon">
                    <Clock3 size={16} />
                  </span>
                  <span className="text-app min-w-0 flex-1 truncate text-sm">{item}</span>
                </button>
              ))}
            </>
          ) : typed.length < MIN_CHARS ? (
            <p className="global-search-note">{t('globalSearch.minChars', { count: MIN_CHARS })}</p>
          ) : (
            <>
              {entries.map((entry, index) => {
                const Icon = entry.icon
                const startsGroup = index === 0 || entries[index - 1].group !== entry.group
                return (
                  <div key={entry.key}>
                    {startsGroup && <div className="global-search-head">{entry.group}</div>}
                    <button
                      type="button"
                      role="option"
                      aria-selected={index === activeIndex}
                      data-entry-index={index}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => choose(entry)}
                      className={`global-search-item ${index === activeIndex ? 'is-active' : ''} ${entry.viewAll ? 'is-view-all' : ''}`}
                    >
                      <span className="global-search-icon">
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="text-app block truncate text-sm font-semibold">
                          {entry.title}
                        </span>
                        {entry.subtitle && (
                          <span className="text-app-muted block truncate text-xs">
                            {entry.subtitle}
                          </span>
                        )}
                      </span>
                      {entry.amount != null && (
                        <span className="text-app shrink-0 text-xs font-semibold tabular-nums">
                          {formatAmount(entry.amount)} đ
                        </span>
                      )}
                      {entry.status && (
                        <StatusLabel status={entry.status} />
                      )}
                    </button>
                  </div>
                )
              })}
              {loading && <p className="global-search-note">{t('globalSearch.searching')}</p>}
              {!loading && failed === keyword && (
                <p className="global-search-note text-danger">{t('globalSearch.error')}</p>
              )}
              {!loading && failed !== keyword && entries.length === 0 && (
                <p className="global-search-note">{t('globalSearch.noResults', { keyword: typed })}</p>
              )}
              <div className="global-search-foot">
                <span>
                  <kbd>↑</kbd>
                  <kbd>↓</kbd> {t('globalSearch.hint.navigate')}
                </span>
                <span>
                  <kbd>Enter</kbd> {t('globalSearch.hint.open')}
                </span>
                <span>
                  <kbd>Esc</kbd> {t('globalSearch.hint.close')}
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** Nhãn trạng thái: chỉ hiện khi có bản dịch, tránh lộ mã enum thô. */
function StatusLabel({ status }: { status: string }) {
  const { t } = useTranslation()
  const label = t(`globalSearch.status.${status.toLowerCase()}`, { defaultValue: '' })
  if (!label) return null
  return <span className={`status-badge shrink-0 ${statusTone(status)}`}>{label}</span>
}
