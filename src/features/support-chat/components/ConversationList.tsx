import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import type {
  ChatConversation,
  ChatInboxFilter,
  ChatPage,
  ChatSettings,
} from '../../../common/types'
import { chatWaitingMinutes } from '../utils/chat-state'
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
  return (
    <aside className="border-app-border bg-surface flex min-h-0 flex-col border-r">
      <div className="space-y-2 border-b border-app-border p-3">
        <input
          className="support-input w-full"
          aria-label={t('supportChat.search')}
          placeholder={t('supportChat.search')}
          value={filter.keyword ?? ''}
          onChange={(e) => change({ keyword: e.target.value })}
        />
        <div className="flex flex-wrap gap-1">
          {(['all', 'mine', 'unassigned', 'closed'] as const).map((value) => (
            <button
              key={value}
              className={`support-button ${tab === value ? 'bg-primary text-on-primary' : ''}`}
              onClick={() =>
                change({
                  scope: value === 'mine' ? 'MINE' : value === 'unassigned' ? 'UNASSIGNED' : 'ALL',
                  status: value === 'closed' ? 'CLOSED' : 'OPEN',
                })
              }
            >
              {t(`supportChat.${value}`)}
            </button>
          ))}
        </div>
        <select
          className="support-input w-full"
          aria-label={t('supportChat.allBuildings')}
          value={filter.buildingId ?? ''}
          onChange={(e) => change({ buildingId: e.target.value || undefined })}
        >
          <option value="">{t('supportChat.allBuildings')}</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <div className="flex flex-wrap gap-2 text-xs">
          {(['noRoomOnly', 'myBuildingsOnly', 'unreadOnly'] as const).map((key) => (
            <label className="flex items-center gap-1" key={key}>
              <input
                type="checkbox"
                checked={!!filter[key]}
                onChange={(e) => change({ [key]: e.target.checked })}
              />
              {t(
                `supportChat.${key === 'noRoomOnly' ? 'noRoom' : key === 'myBuildingsOnly' ? 'myBuildings' : 'unreadOnly'}`,
              )}
            </label>
          ))}
        </div>
      </div>
      <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto">
        {page?.content.map((c) => {
          const minutes = c.waitingSince
            ? Math.floor((now - Date.parse(c.waitingSince)) / 60000)
            : 0
          const slow =
            c.waitingSince &&
            settings &&
            chatWaitingMinutes(
              settings.workingHours,
              settings.timezone,
              c.waitingSince,
              now,
              settings.slowResponseMinutes,
            ) >= settings.slowResponseMinutes
          return (
            <button
              key={c.id}
              className={`border-app-border hover:bg-secondary/10 block w-full border-b p-3 text-left ${c.id === selectedId ? 'bg-secondary/20' : ''}`}
              onClick={() => onSelect(c)}
            >
              <div className="flex items-center justify-between gap-2">
                <strong className="truncate text-sm">{c.studentName}</strong>
                {c.unreadByStaff > 0 && (
                  <span className="bg-danger text-on-primary rounded-full px-2 text-xs">
                    {c.unreadByStaff}
                  </span>
                )}
              </div>
              <p className="text-app-muted mt-1 text-xs">
                {c.studentCode} ·{' '}
                {c.roomCode ? `${c.roomCode} · ${c.buildingName ?? ''}` : t('supportChat.noRoom')}
              </p>
              <p className="mt-2 truncate text-sm">{c.lastMessagePreview}</p>
              <div className="text-app-muted mt-2 flex justify-between gap-2 text-xs">
                <span className={slow ? 'text-danger font-semibold' : ''}>
                  {c.waitingSince
                    ? t('supportChat.waiting', { minutes })
                    : c.assignedEmployeeName
                      ? t('supportChat.assigned', { name: c.assignedEmployeeName })
                      : t('supportChat.unassigned')}
                </span>
                <span>
                  {c.lastMessageAt
                    ? new Date(c.lastMessageAt).toLocaleTimeString(
                        i18n.language === 'en' ? 'en-GB' : 'vi-VN',
                        { hour: '2-digit', minute: '2-digit' },
                      )
                    : ''}
                </span>
              </div>
            </button>
          )
        })}
        {page?.content.length === 0 && (
          <p className="text-app-muted p-4 text-center text-sm">{t('supportChat.empty')}</p>
        )}
      </div>
      <div className="border-app-border flex items-center justify-between border-t p-2 text-xs">
        <button
          className="support-button"
          disabled={!filter.page}
          onClick={() => change({ page: filter.page - 1 })}
        >
          {t('supportChat.previous')}
        </button>
        <span>
          {t('supportChat.page', {
            page: filter.page + 1,
            total: Math.max(1, page?.totalPages ?? 1),
          })}
        </span>
        <button
          className="support-button"
          disabled={!page || page.last}
          onClick={() => change({ page: filter.page + 1 })}
        >
          {t('supportChat.next')}
        </button>
      </div>
    </aside>
  )
}
