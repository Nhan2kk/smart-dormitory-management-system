import { ChevronLeft, ChevronRight, Clock3, SearchX, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  SearchToolbar,
  type ActiveFilterChip,
} from '../../../common/components/SearchToolbar/SearchToolbar'
import { SearchField, SearchSelect } from '../../../common/components/SearchToolbar/SearchFields'
import type {
  ChatConversation,
  ChatInboxFilter,
  ChatPage,
  ChatSettings,
} from '../../../common/types'
import { chatWaitingMinutes } from '../utils/chat-state'
import { ChatAvatar } from './ChatAvatar'

export function ConversationList({
  page,
  filter,
  onFilter,
  selectedId,
  onSelect,
  settings,
  buildings,
}: {
  page: ChatPage | null
  filter: ChatInboxFilter
  onFilter: (filter: ChatInboxFilter) => void
  selectedId?: string
  onSelect: (conversation: ChatConversation) => void
  settings: ChatSettings | null
  buildings: { id: string; name: string }[]
}) {
  const { t, i18n } = useTranslation()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const change = (patch: Partial<ChatInboxFilter>) =>
    onFilter({ ...filter, ...patch, page: patch.page ?? 0 })
  const tab =
    filter.status === 'CLOSED'
      ? 'closed'
      : filter.scope === 'MINE'
        ? 'mine'
        : filter.scope === 'UNASSIGNED'
          ? 'unassigned'
          : 'all'
  const activeChips: ActiveFilterChip<ChatInboxFilter>[] = []
  if (filter.buildingId)
    activeChips.push({
      key: 'buildingId',
      label: buildings.find((b) => b.id === filter.buildingId)?.name ?? filter.buildingId,
    })
  for (const key of ['noRoomOnly', 'myBuildingsOnly', 'unreadOnly'] as const) {
    if (filter[key])
      activeChips.push({
        key,
        label: t(
          `supportChat.${key === 'noRoomOnly' ? 'noRoom' : key === 'myBuildingsOnly' ? 'myBuildings' : 'unreadOnly'}`,
        ),
      })
  }
  return (
    <aside className="bg-surface flex min-h-0 flex-col text-[13px]">
      <div className="border-app-border shrink-0 space-y-3 border-b p-4">
        <div className="flex items-center gap-2">
          <h2 className="text-[14px] font-semibold">{t('supportChat.conversations')}</h2>
          <span className="bg-surface-muted text-app-muted ml-auto rounded-full px-2.5 py-0.5 font-medium">
            {page?.totalElements ?? '—'}
          </span>
        </div>
        <SearchToolbar
          compact
          fullWidth
          keyword={filter.keyword}
          onSearch={(keyword) => change({ keyword })}
          placeholder={t('supportChat.search')}
          filters={filter}
          defaultFilters={{
            ...filter,
            buildingId: undefined,
            noRoomOnly: false,
            myBuildingsOnly: false,
            unreadOnly: false,
          }}
          onApply={(values) => change({ ...values, page: 0 })}
          activeChips={activeChips}
          renderFields={(draft, setField) => (
            <>
              <SearchSelect
                label={t('supportChat.building')}
                value={draft.buildingId ?? ''}
                onChange={(value) => setField('buildingId', value || undefined)}
                options={[
                  { value: '', label: t('supportChat.allBuildings') },
                  ...buildings.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
              <SearchField label={t('supportChat.filterConversations')} wide>
                <div className="text-app grid gap-3 rounded-xl border border-app-border p-3">
                  {(['noRoomOnly', 'myBuildingsOnly', 'unreadOnly'] as const).map((key) => (
                    <label className="flex cursor-pointer items-center gap-2" key={key}>
                      <input
                        className="accent-primary size-4"
                        type="checkbox"
                        checked={!!draft[key]}
                        onChange={(e) => setField(key, e.target.checked)}
                      />
                      {t(
                        `supportChat.${key === 'noRoomOnly' ? 'noRoom' : key === 'myBuildingsOnly' ? 'myBuildings' : 'unreadOnly'}`,
                      )}
                    </label>
                  ))}
                </div>
              </SearchField>
            </>
          )}
        />
        <div
          className="border-app-border flex gap-0.5 overflow-x-auto rounded-lg border p-0.5"
          aria-label={t('supportChat.filterConversations')}
        >
          {(['all', 'mine', 'unassigned', 'closed'] as const).map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={tab === value}
              className={`min-w-max flex-1 rounded-md px-2 py-2 font-medium transition-colors ${tab === value ? 'bg-primary text-on-primary' : 'text-app-muted hover:bg-surface-muted hover:text-app'}`}
              onClick={() =>
                change({
                  scope: value === 'mine' ? 'MINE' : value === 'unassigned' ? 'UNASSIGNED' : 'ALL',
                  status: value === 'closed' ? 'CLOSED' : 'OPEN',
                })
              }
            >
              {t(`supportChat.${value}`)}
              {tab === value && page && <span className="ml-1">({page.totalElements})</span>}
            </button>
          ))}
        </div>
      </div>
      <div
        className="app-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto p-2"
        aria-label={t('supportChat.conversations')}
      >
        {page?.content.map((c) => {
          const minutes = c.waitingSince
            ? Math.max(0, Math.floor((now - Date.parse(c.waitingSince)) / 60000))
            : 0
          const waitingMinutes =
            c.waitingSince && settings
              ? chatWaitingMinutes(
                  settings.workingHours,
                  settings.timezone,
                  c.waitingSince,
                  now,
                  settings.slowResponseMinutes,
                )
              : 0
          const slow =
            !!c.waitingSince && !!settings && waitingMinutes >= settings.slowResponseMinutes
          return (
            <button
              type="button"
              key={c.id}
              aria-current={c.id === selectedId ? 'true' : undefined}
              className={`group flex w-full gap-3 rounded-xl border p-3 text-left transition-colors ${c.id === selectedId ? 'bg-primary/5 border-primary/20' : 'hover:bg-surface-muted border-transparent'}`}
              onClick={() => onSelect(c)}
            >
              <ChatAvatar name={c.studentName} url={c.studentAvatarUrl} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span
                    className={`min-w-0 flex-1 truncate ${c.unreadByStaff ? 'font-semibold' : 'font-medium'}`}
                  >
                    {c.studentName}
                  </span>
                  <time className="text-app-muted shrink-0" dateTime={c.lastMessageAt ?? undefined}>
                    {c.lastMessageAt
                      ? new Date(c.lastMessageAt).toLocaleTimeString(
                          i18n.language === 'en' ? 'en-GB' : 'vi-VN',
                          { hour: '2-digit', minute: '2-digit' },
                        )
                      : ''}
                  </time>
                </span>
                <span className="text-app-muted mt-0.5 block truncate">
                  {c.studentCode} · {c.roomCode ?? t('supportChat.noRoom')}
                </span>
                {/* Chưa có tin nhắn thì bỏ hẳn dòng xem trước. */}
                {(c.lastMessagePreview || c.unreadByStaff > 0) && (
                  <span className="mt-2 flex items-center gap-2">
                    <span
                      className={`min-w-0 flex-1 truncate ${c.unreadByStaff ? 'text-app' : 'text-app-muted'}`}
                    >
                      {c.lastMessagePreview && c.lastSenderRole === 'STAFF' && (
                        <span className="font-medium">{t('supportChat.staffReplyPrefix')} </span>
                      )}
                      {c.lastMessagePreview}
                    </span>
                    {c.unreadByStaff > 0 && (
                      <span className="bg-primary text-on-primary grid min-h-5 min-w-5 shrink-0 place-items-center rounded-full px-1.5 font-medium">
                        {c.unreadByStaff > 99 ? '99+' : c.unreadByStaff}
                      </span>
                    )}
                  </span>
                )}
                <span
                  className={`mt-2 inline-flex max-w-full items-center gap-1 truncate ${c.status === 'CLOSED' ? 'text-success' : slow ? 'text-danger' : !c.assignedEmployeeId ? 'text-app-muted' : 'text-primary'}`}
                >
                  {slow && <Clock3 size={13} className="shrink-0" />}
                  {!slow && c.assignedEmployeeName && (
                    <UserRound size={14} className="shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {c.status === 'CLOSED' ? (
                      t('supportChat.closed')
                    ) : slow ? (
                      t('supportChat.waiting', { minutes })
                    ) : c.assignedEmployeeName ? (
                      <>
                        {t('supportChat.employee')}:{' '}
                        <strong className="font-semibold">{c.assignedEmployeeName}</strong>
                      </>
                    ) : (
                      t('supportChat.awaitingAssignment')
                    )}
                  </span>
                </span>
              </span>
            </button>
          )
        })}
        {page?.content.length === 0 && (
          <div className="text-app-muted flex flex-col items-center gap-3 px-4 py-12 text-center">
            <SearchX size={28} strokeWidth={1.5} aria-hidden="true" />
            <p>{t('supportChat.empty')}</p>
          </div>
        )}
      </div>
      <div className="border-app-border text-app-muted flex shrink-0 items-center justify-between gap-2 border-t px-4 py-3">
        <span>{t('supportChat.conversationCount', { count: page?.totalElements ?? 0 })}</span>
        <div className="flex gap-1.5">
          <button
            type="button"
            className="support-button !p-1.5"
            aria-label={t('supportChat.previous')}
            disabled={!filter.page}
            onClick={() => change({ page: filter.page - 1 })}
          >
            <ChevronLeft size={16} />
          </button>
          <span
            className="bg-primary/5 text-primary grid min-w-8 place-items-center rounded-lg px-2 font-medium"
            aria-label={t('supportChat.page', {
              page: filter.page + 1,
              total: Math.max(1, page?.totalPages ?? 1),
            })}
          >
            {filter.page + 1}
          </span>
          <button
            type="button"
            className="support-button !p-1.5"
            aria-label={t('supportChat.next')}
            disabled={!page || page.last}
            onClick={() => change({ page: filter.page + 1 })}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </aside>
  )
}
