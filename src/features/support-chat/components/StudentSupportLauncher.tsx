import { Headset, MessagesSquare, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants'
import { hasPermission } from '../../../common/utils/permission'
import type { ChatInfo } from '../../../common/types'
import { StudentChatPopup } from '../../chat-ai/components/StudentChatPopup'
import { supportChatApi } from '../api/support-chat.api'
import { useChatBadge } from '../hooks/useChatBadge'
import { StudentSupportChatPopup } from './StudentSupportChatPopup'
import '../student-support-launcher.css'

export function StudentSupportLauncher({ aiAllowed }: { aiAllowed: boolean }) {
  const { t, i18n } = useTranslation()
  const { user } = useAuthStore()
  const [search, setSearch] = useSearchParams()
  const allowed = hasPermission(user, PERMISSIONS.CHAT_USE)
  const [menu, setMenu] = useState(false)
  const [popup, setPopup] = useState<'ai' | 'staff' | null>(null)
  const [minimized, setMinimized] = useState(false)
  const [mounted, setMounted] = useState({ ai: false, staff: false })
  const [info, setInfo] = useState<ChatInfo | null>(null)
  const count = useChatBadge(true)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const main = useRef<HTMLButtonElement>(null)
  const options = useRef<HTMLDivElement>(null)
  const choose = (kind: 'ai' | 'staff') => {
    setMinimized(false)
    setMounted((s) => ({ ...s, [kind]: true }))
    setPopup(kind)
    setMenu(false)
  }
  useEffect(() => {
    if (!allowed) return
    void supportChatApi
      .info()
      .then(setInfo)
      .catch(() => undefined)
    const id = setInterval(() => {
      void supportChatApi
        .info()
        .then(setInfo)
        .catch(() => undefined)
    }, 60000)
    return () => clearInterval(id)
  }, [allowed])
  useEffect(() => {
    if (allowed && search.get('supportChat') === '1') {
      const timer = setTimeout(() => {
        setMounted((s) => ({ ...s, staff: true }))
        setPopup('staff')
        setMinimized(false)
        setMenu(false)
        const params = new URLSearchParams(search)
        params.delete('supportChat')
        setSearch(params, { replace: true })
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [allowed, search, setSearch])
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (
        event.key === 'Escape' &&
        !event.defaultPrevented &&
        !(event.target instanceof Element && event.target.closest('[aria-modal="true"]'))
      ) {
        setPopup(null)
        setMenu(false)
        main.current?.focus()
      }
    }
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('keydown', escape)
      clearTimeout(timer.current)
    }
  }, [])
  const staffStatus = info
    ? info.isWorkingHours
      ? t('supportChat.working')
      : t('supportChat.offHours', {
          time: new Date(info.nextOpenAt).toLocaleTimeString(
            i18n.language === 'en' ? 'en-GB' : 'vi-VN',
            { timeZone: info.timezone, hour: '2-digit', minute: '2-digit' },
          ),
        })
    : ''
  if (!aiAllowed && !allowed) return null
  return (
    <div className="system-accent contents">
      {mounted.ai && <StudentChatPopup open={popup === 'ai'} onClose={() => setPopup(null)} />}
      {mounted.staff && allowed && (
        <StudentSupportChatPopup
          open={popup === 'staff'}
          onClose={() => {
            setPopup(null)
            setMinimized(false)
            main.current?.focus()
          }}
          onMinimize={() => {
            setPopup(null)
            setMenu(false)
            setMinimized(true)
            main.current?.focus()
          }}
        />
      )}
      {minimized && allowed && !popup && (
        <div className="border-app-border bg-surface text-app shadow-card fixed right-24 bottom-6 z-[45] flex max-w-[calc(100vw-112px)] items-center overflow-hidden rounded-full border">
          <button
            type="button"
            className="hover:bg-surface-muted flex min-w-0 items-center gap-2 py-2.5 pr-2 pl-4 text-[13px] font-medium"
            onClick={() => choose('staff')}
            aria-label={t('supportChat.restoreChat')}
          >
            <Headset size={17} className="text-primary shrink-0" aria-hidden="true" />
            <span className="truncate">{t('supportChat.management')}</span>
            {count > 0 && (
              <span className="bg-primary text-on-primary rounded-full px-1.5">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </button>
          <button
            type="button"
            className="text-app-muted hover:text-app shrink-0 p-2.5"
            onClick={() => setMinimized(false)}
            aria-label={t('common.close')}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <div
        className={`student-support-launcher ${menu ? 'is-expanded' : ''}`}
        onMouseEnter={() => {
          clearTimeout(timer.current)
          if (matchMedia('(hover: hover)').matches && !popup && !minimized) setMenu(true)
        }}
        onMouseLeave={() => {
          timer.current = setTimeout(() => setMenu(false), 250)
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenu(false)
        }}
      >
        <div
          ref={options}
          id="student-support-options"
          className="support-launcher-options"
          role="menu"
          aria-label={t('supportChat.support')}
          inert={!menu}
          onKeyDown={(event) => {
            if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
            event.preventDefault()
            const items = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'),
            )
            const current = items.indexOf(document.activeElement as HTMLButtonElement)
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? items.length - 1
                  : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
            items[next]?.focus()
          }}
        >
          {aiAllowed && (
            <button
              role="menuitem"
              type="button"
              className="support-launcher-option"
              aria-label={`${t('supportChat.ai')}, ${t('supportChat.aiSubtitle')}`}
              onClick={() => choose('ai')}
            >
              <span className="support-launcher-label" aria-hidden="true">
                <span className="support-launcher-title">{t('supportChat.ai')}</span>
                <small className="support-launcher-description">
                  {t('supportChat.aiSubtitle')}
                </small>
              </span>
              <span className="support-option-icon" aria-hidden="true">
                <Sparkles size={22} />
              </span>
            </button>
          )}
          {allowed && (
            <button
              role="menuitem"
              type="button"
              className="support-launcher-option"
              aria-label={`${t('supportChat.management')}${staffStatus ? `, ${staffStatus}` : ''}${count > 0 ? `, ${t('supportChat.unreadCount', { count })}` : ''}`}
              onClick={() => choose('staff')}
            >
              <span className="support-launcher-label" aria-hidden="true">
                <span className="support-launcher-title">{t('supportChat.management')}</span>
                {info && (
                  <small className="support-launcher-description">
                    <span
                      className={`support-launcher-status ${info.isWorkingHours ? 'is-working' : ''}`}
                    />
                    {staffStatus}
                  </small>
                )}
              </span>
              <span className="support-option-icon" aria-hidden="true">
                <Headset size={22} />
                {count > 0 && <span className="support-badge">{Math.min(count, 99)}</span>}
              </span>
            </button>
          )}
        </div>
        <button
          ref={main}
          type="button"
          className={`support-launcher-main bg-primary text-on-primary ${popup || menu ? 'is-open' : ''} ${count ? 'has-unread' : ''}`}
          aria-label={t(popup ? 'common.close' : 'supportChat.support')}
          aria-expanded={menu || !!popup}
          aria-haspopup="menu"
          aria-controls="student-support-options"
          onKeyDown={(event) => {
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault()
              setMenu(true)
              requestAnimationFrame(() => {
                const items =
                  options.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')
                const next = event.key === 'ArrowUp' ? (items?.length ?? 1) - 1 : 0
                items?.[next]?.focus()
              })
            }
          }}
          onClick={(event) => {
            clearTimeout(timer.current)
            if (minimized) choose('staff')
            else if (popup) setPopup(null)
            else {
              setMenu((s) => !s)
              if (!menu && event.detail === 0) {
                requestAnimationFrame(() =>
                  options.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus(),
                )
              }
            }
          }}
        >
          {count > 0 && (
            <span key={`pulse-${count}`} className="support-launcher-pulse" aria-hidden="true" />
          )}
          <span className="support-main-closed">
            <MessagesSquare size={25} />
          </span>
          <span className="support-main-open">
            <X size={25} />
          </span>
          {count > 0 && (
            <span key={count} className="support-badge">
              {Math.min(count, 99)}
            </span>
          )}
        </button>
      </div>
    </div>
  )
}
