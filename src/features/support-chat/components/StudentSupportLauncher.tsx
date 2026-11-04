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
  const [mounted, setMounted] = useState({ ai: false, staff: false })
  const [info, setInfo] = useState<ChatInfo | null>(null)
  const count = useChatBadge(true)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const main = useRef<HTMLButtonElement>(null)
  const options = useRef<HTMLDivElement>(null)
  const choose = (kind: 'ai' | 'staff') => {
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
      if (event.key === 'Escape') {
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
  if (!aiAllowed && !allowed) return null
  return (
    <>
      {mounted.ai && <StudentChatPopup open={popup === 'ai'} onClose={() => setPopup(null)} />}
      {mounted.staff && allowed && (
        <StudentSupportChatPopup open={popup === 'staff'} onClose={() => setPopup(null)} />
      )}
      <div
        className={`student-support-launcher ${menu ? 'is-expanded' : ''}`}
        onMouseEnter={() => {
          clearTimeout(timer.current)
          if (matchMedia('(hover: hover)').matches && !popup) setMenu(true)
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
        >
          {aiAllowed && (
            <button
              role="menuitem"
              className="support-launcher-option"
              onClick={() => choose('ai')}
            >
              <span className="support-launcher-label">{t('supportChat.ai')}</span>
              <span className="support-option-icon bg-secondary text-primary">
                <Sparkles size={22} />
              </span>
            </button>
          )}
          {allowed && (
            <button
              role="menuitem"
              className="support-launcher-option"
              onClick={() => choose('staff')}
            >
              <span className="support-launcher-label">
                {t('supportChat.management')}
                <small className="text-app-muted block text-xs">
                  {info?.isWorkingHours
                    ? t('supportChat.working')
                    : info
                      ? t('supportChat.offHours', {
                          time: new Date(info.nextOpenAt).toLocaleTimeString(
                            i18n.language === 'en' ? 'en-GB' : 'vi-VN',
                            { timeZone: info.timezone, hour: '2-digit', minute: '2-digit' },
                          ),
                        })
                      : ''}
                </small>
              </span>
              <span className="support-option-icon bg-success text-on-primary">
                <Headset size={22} />
                {count > 0 && <span className="support-badge">{Math.min(count, 99)}</span>}
              </span>
            </button>
          )}
        </div>
        <button
          ref={main}
          className={`support-launcher-main bg-primary text-on-primary ${popup || menu ? 'is-open' : ''} ${count ? 'has-unread' : ''}`}
          aria-label={t(popup ? 'common.close' : 'supportChat.support')}
          aria-expanded={menu || !!popup}
          aria-haspopup="menu"
          aria-controls="student-support-options"
          onKeyDown={(event) => {
            if ((event.key === 'Tab' && !event.shiftKey && menu) || event.key === 'ArrowUp') {
              event.preventDefault()
              setMenu(true)
              requestAnimationFrame(() =>
                options.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus(),
              )
            }
          }}
          onClick={() => {
            clearTimeout(timer.current)
            if (popup) setPopup(null)
            else setMenu((s) => !s)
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
    </>
  )
}
