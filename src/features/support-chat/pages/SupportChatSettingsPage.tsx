import { RefreshButton } from '../../../common/components'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAppStore } from '../../../app/store'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import type { ChatSettings } from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
import { ChatSettingsForm } from '../components/ChatSettingsForm'
import { QuickReplyManager } from '../components/QuickReplyManager'
import { ChatStatsPanel } from '../components/ChatStatsPanel'
import '../student-support-launcher.css'
export function SupportChatSettingsPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [settings, setSettings] = useState<ChatSettings | null>(null)
  const [loading, setLoading] = useState(true)
  // Tăng lên để tải lại cài đặt (nút tải lại).
  const [reloadKey, setReloadKey] = useState(0)
  useEffect(() => {
    void supportChatApi
      .settings()
      .then(setSettings)
      .catch((error) => notify(error.message, 'error'))
      .finally(() => setLoading(false))
  }, [notify, reloadKey])
  return (
    <div className="system-accent text-app flex h-full min-h-0 flex-col gap-3">
      <header className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold">{t('supportChat.settings')}</h1>
        <div className="flex items-center gap-2">
          <Link className="support-button" to={ROUTE_PATHS.supportChat}>
            {t('supportChat.title')}
          </Link>
          <RefreshButton
            onClick={() => {
              setLoading(true)
              setReloadKey((value) => value + 1)
            }}
            loading={loading}
          />
        </div>
      </header>
      <div className="app-scrollbar grid min-h-0 flex-1 items-start gap-4 overflow-auto lg:grid-cols-2">
        {settings && <ChatSettingsForm initial={settings} />}
        <div className="space-y-4">
          <QuickReplyManager />
          <ChatStatsPanel />
        </div>
      </div>
    </div>
  )
}
