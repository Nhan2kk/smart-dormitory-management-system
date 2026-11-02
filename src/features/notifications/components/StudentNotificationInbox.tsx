import '../student-inbox.css'
import { BellRing, CalendarClock, CheckCheck, Megaphone, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNotificationStore } from '../../../app/store/notification.store'
import { Dropdown, Skeleton } from '../../../common/components'
import type { SystemNotification } from '../../../common/types'
import { formatDateTime } from '../../../common/utils/date'
import {
  kindPresentation,
  matchesFilter,
  type InboxFilter,
} from '../utils/notification-presentation'
import { NotificationDetailDialog } from './NotificationDetailDialog'

type Tab = 'all' | 'unread' | 'important'
type Source = 'all' | 'system' | 'announcement' | 'manual'
type Period = 'all' | 'today' | 'week' | 'month'

const TABS: Tab[] = ['all', 'unread', 'important']
const SOURCES: Exclude<Source, 'all'>[] = ['system', 'announcement', 'manual']
const PERIODS: Period[] = ['all', 'today', 'week', 'month']
const PERIOD_DAYS: Record<Exclude<Period, 'all'>, number> = { today: 0, week: 6, month: 29 }
const PAGE = 10

/** Đầu ngày theo giờ máy người dùng, dùng để lọc và nhóm thông báo theo ngày. */
function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

/** Hộp thư thông báo của sinh viên dạng website: tab trạng thái, lọc nguồn và thời gian, nhóm theo ngày. */
export function StudentNotificationInbox() {
  const { t, i18n } = useTranslation()
  const store = useNotificationStore()
  const [tab, setTab] = useState<Tab>('all')
  const [source, setSource] = useState<Source>('all')
  const [period, setPeriod] = useState<Period>('all')
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const notifications = store.notifications
  const resetPaging = () => setLimit(PAGE)

  const count = (filter: InboxFilter) =>
    notifications.filter((item) => matchesFilter(item, filter)).length

  const filtered = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase(locale)
    const today = startOfDay(new Date())
    const since = period === 'all' ? null : today - PERIOD_DAYS[period] * 86_400_000
    return notifications
      .filter((item) => matchesFilter(item, tab))
      .filter((item) => source === 'all' || matchesFilter(item, source))
      .filter((item) => since === null || Date.parse(item.sentAt) >= since)
      .filter(
        (item) =>
          !keyword ||
          item.title.toLocaleLowerCase(locale).includes(keyword) ||
          item.content.toLocaleLowerCase(locale).includes(keyword) ||
          Boolean(item.createdByName?.toLocaleLowerCase(locale).includes(keyword)),
      )
      .sort((left, right) => Date.parse(right.sentAt) - Date.parse(left.sentAt))
  }, [locale, notifications, period, search, source, tab])

  const visible = filtered.slice(0, limit)
  const groups = useMemo(() => {
    const today = startOfDay(new Date())
    const result: Array<{ key: 'today' | 'yesterday' | 'earlier'; items: SystemNotification[] }> =
      []
    for (const item of visible) {
      const day = startOfDay(new Date(item.sentAt))
      const key = day >= today ? 'today' : day >= today - 86_400_000 ? 'yesterday' : 'earlier'
      const group = result.find((entry) => entry.key === key)
      if (group) group.items.push(item)
      else result.push({ key, items: [item] })
    }
    return result
  }, [visible])
  const selected = selectedId ? notifications.find((item) => item.id === selectedId) : null

  const open = (item: SystemNotification) => {
    setSelectedId(item.id)
    if (!item.isRead) void store.markAsRead(item.id)
  }

  return (
    <div className="student-inbox">
      <header className="student-inbox-head">
        <div>
          <h1 className="student-inbox-title">{t('notifyInbox.title')}</h1>
          <p className="text-app-muted mt-1 text-[15px]">{t('studentPortal.inbox.subtitle')}</p>
        </div>
        <button
          type="button"
          disabled={store.unreadCount === 0}
          onClick={() => void store.markAllAsRead()}
          className="student-inbox-outline"
        >
          <CheckCheck size={17} /> {t('studentPortal.inbox.markAll')}
        </button>
      </header>

      <div className="student-inbox-filters">
        <label className="student-inbox-search">
          <Search size={18} className="text-app-muted shrink-0" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              resetPaging()
            }}
            placeholder={t('notifyInbox.search')}
            className="text-app min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
          {search && (
            <button
              type="button"
              aria-label={t('common.close')}
              onClick={() => setSearch('')}
              className="text-app-muted interactive-muted grid h-7 w-7 place-items-center rounded-full"
            >
              <X size={15} />
            </button>
          )}
        </label>
        <Dropdown
          icon={Megaphone}
          prefix={`${t('studentPortal.inbox.source')}:`}
          className="h-12"
          value={source}
          options={[
            { value: 'all', label: t('studentPortal.inbox.all') },
            ...SOURCES.map((value) => ({ value, label: t(`notifyInbox.filters.${value}`) })),
          ]}
          onChange={(value) => {
            setSource(value as Source)
            resetPaging()
          }}
        />
        <Dropdown
          icon={CalendarClock}
          prefix={`${t('studentPortal.inbox.time')}:`}
          className="h-12"
          value={period}
          options={PERIODS.map((value) => ({
            value,
            label: t(`studentPortal.inbox.times.${value}`),
          }))}
          onChange={(value) => {
            setPeriod(value as Period)
            resetPaging()
          }}
        />
      </div>

      <div className="student-inbox-tabs">
        <nav
          className="-mb-px flex max-w-full gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label={t('notifyInbox.title')}
        >
          {TABS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => {
                setTab(value)
                resetPaging()
              }}
              className={`student-inbox-tab ${tab === value ? 'is-active' : ''}`}
            >
              {t(`notifyInbox.filters.${value}`)} <span>({count(value)})</span>
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap gap-2">
          {SOURCES.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={source === value}
              onClick={() => {
                setSource(source === value ? 'all' : value)
                resetPaging()
              }}
              className={`student-inbox-source ${source === value ? 'is-active' : ''}`}
            >
              {t(`notifyInbox.filters.${value}`)} ({count(value)})
            </button>
          ))}
        </div>
      </div>

      {store.loading && notifications.length === 0 ? (
        <div className="mt-5 space-y-3">
          {[0, 1, 2, 3, 4].map((index) => (
            <Skeleton key={index} className="h-[84px] w-full rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="student-inbox-empty">
          <BellRing size={32} />
          <p className="text-app text-base font-semibold">{t('studentPortal.inbox.emptyTitle')}</p>
          <p className="text-sm">{t('studentPortal.inbox.emptyHint')}</p>
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          {groups.map((group) => (
            <section key={group.key}>
              <h2 className="student-inbox-group">
                {t(`studentPortal.inbox.groups.${group.key}`)}
              </h2>
              <ul className="space-y-2.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <InboxItem item={item} onOpen={() => open(item)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {(filtered.length > limit || store.hasMore) && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            disabled={store.loading}
            onClick={() => {
              if (filtered.length > limit) setLimit((value) => value + PAGE)
              else void store.loadMore()
            }}
            className="student-inbox-outline"
          >
            {t(
              filtered.length > limit
                ? 'studentPortal.inbox.showMore'
                : 'studentPortal.inbox.loadOlder',
            )}
          </button>
        </div>
      )}

      {selected && (
        <NotificationDetailDialog
          notification={selected}
          onAcknowledge={(id) => void store.acknowledge(id)}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  )
}

/** Một dòng thông báo: chấm chưa đọc, biểu tượng theo loại, tiêu đề, nhãn, nội dung rút gọn và thời gian. */
function InboxItem({ item, onOpen }: { item: SystemNotification; onOpen: () => void }) {
  const { t } = useTranslation()
  const presentation = kindPresentation[item.kind]
  const Icon = presentation.icon
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`student-inbox-item ${item.isRead ? '' : 'is-unread'}`}
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${presentation.iconClass}`}
      >
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <strong className="student-inbox-item-title">{item.title}</strong>
          {item.priority !== 'NORMAL' && (
            <span className="soft-danger rounded-full px-2 py-0.5 text-[11px] font-semibold">
              {t(`notifyInbox.priorities.${item.priority}`)}
            </span>
          )}
        </span>
        <span className="text-app-muted mt-1 line-clamp-2 block text-[13px] leading-relaxed">
          {item.content}
        </span>
        <span className="text-app-muted mt-1.5 flex flex-wrap items-center gap-x-2 text-xs">
          <span className={`${presentation.labelClass} rounded-full px-2 py-0.5 font-semibold`}>
            {t(`notifyInbox.kinds.${item.kind}`)}
          </span>
          <span>{t(`notifyInbox.sources.${item.sourceType}`)}</span>
          <time className="sm:hidden" dateTime={item.sentAt}>
            · {formatDateTime(item.sentAt, { seconds: false })}
          </time>
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-2">
        <time className="text-app-muted hidden text-xs sm:block" dateTime={item.sentAt}>
          {formatDateTime(item.sentAt, { seconds: false })}
        </time>
        {!item.isRead && <span className="student-inbox-dot" aria-hidden />}
      </span>
    </button>
  )
}
