import { BellRing, Clock3, Eye, Radio, Save, Send } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown } from '../../../common/components'
import type {
  NotificationAudienceType,
  NotificationPriority,
  NotificationKind,
} from '../../../common/types'
import { MOCK_NOTIFICATION_TEMPLATES } from '../../../mocks/admin-notifications.mock'
import { announcementApi, notifyApi } from '../api/notification.api'
import { AudienceTargetPicker } from '../components/AudienceTargetPicker'

type MessageMode = 'announcement' | 'notify'

const AUDIENCE_TYPES: NotificationAudienceType[] = [
  'ALL_STUDENTS',
  'ALL_STAFF',
  'USERS',
  'BUILDINGS',
  'FLOORS',
  'ROOMS',
]

export function NotificationComposePage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const navigate = useNavigate()
  const [mode, setMode] = useState<MessageMode>('announcement')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [type, setType] = useState('GENERAL')
  const [kind, setKind] = useState<Uppercase<NotificationKind>>('INFO')
  const [priority, setPriority] = useState<NotificationPriority>('NORMAL')
  const [audienceType, setAudienceType] = useState<NotificationAudienceType>('ALL_STUDENTS')
  const [targetIds, setTargetIds] = useState<string[]>([])
  const [targetPath, setTargetPath] = useState('')
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(false)
  const [scheduleMode, setScheduleMode] = useState<'now' | 'scheduled'>('now')
  const [sendAt, setSendAt] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const scopedAudienceType =
    audienceType === 'ALL_STUDENTS' || audienceType === 'ALL_STAFF' ? null : audienceType

  const buildCommonInput = () => ({
    title: title.trim(),
    content: content.trim(),
    kind,
    priority,
    audience: { type: audienceType, targetIds },
    requiresAcknowledgement,
    targetPath: targetPath.trim() || null,
  })

  const validate = () => {
    if (!title.trim() || !content.trim()) return t('adminNotifications.compose.validation')
    if (scopedAudienceType && targetIds.length === 0) {
      return t('adminNotifications.compose.targetIdsRequired')
    }
    const path = targetPath.trim()
    if (path && (!path.startsWith('/') || path.startsWith('//'))) {
      return 'Đường dẫn đích phải là đường dẫn nội bộ hợp lệ.'
    }
    if (
      path &&
      ['ALL_STUDENTS', 'BUILDINGS', 'FLOORS', 'ROOMS'].includes(audienceType) &&
      !path.startsWith('/student/')
    ) {
      return 'Thông báo gửi sinh viên cần dẫn tới trang sinh viên.'
    }
    if (path.startsWith('/student/') && audienceType === 'ALL_STAFF') {
      return 'Thông báo gửi nhân viên cần dẫn tới trang quản lý.'
    }
    if (mode === 'announcement' && scheduleMode === 'scheduled' && !sendAt) {
      return t('adminNotifications.compose.scheduleRequired')
    }
    if (
      mode === 'announcement' &&
      scheduleMode === 'scheduled' &&
      Date.parse(sendAt) <= Date.now()
    ) {
      return 'Thời gian phát hành phải ở tương lai.'
    }
    return null
  }

  const submit = async (draft: boolean) => {
    const validationError = validate()
    if (validationError) {
      notify(validationError, 'error')
      return
    }
    setSubmitting(true)
    try {
      if (mode === 'notify') {
        const response = await notifyApi.create(buildCommonInput())
        notify(
          t('adminNotifications.compose.notifySentSuccess', { count: response.recipientCount }),
          'success',
        )
      } else {
        const announcement = await announcementApi.create({
          ...buildCommonInput(),
          type: type.trim().toUpperCase() || 'GENERAL',
          attachments: [],
          scheduledAt:
            scheduleMode === 'scheduled' && sendAt ? new Date(sendAt).toISOString() : null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        })
        if (!draft) await announcementApi.publish(announcement.id)
        notify(
          t(
            draft
              ? 'adminNotifications.compose.announcementDraftSuccess'
              : 'adminNotifications.compose.announcementSentSuccess',
          ),
          'success',
        )
      }
      void navigate(ROUTE_PATHS.notificationManagement)
    } catch (error) {
      notify(error instanceof Error ? error.message : t('common.unknownError'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const previewTime =
    mode === 'notify' || scheduleMode === 'now'
      ? t('adminNotifications.compose.sendNow')
      : sendAt
        ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
            new Date(sendAt),
          )
        : '—'

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4">
        <h1 className="text-app text-[22px] font-semibold">
          {t('adminNotifications.compose.title')}
        </h1>
        <div className="flex gap-2">
          {mode === 'announcement' && (
            <Button variant="secondary" disabled={submitting} onClick={() => void submit(true)}>
              <span className="flex items-center gap-2">
                <Save size={15} /> {t('adminNotifications.compose.saveDraft')}
              </span>
            </Button>
          )}
          <Button disabled={submitting} onClick={() => void submit(false)}>
            <span className="flex items-center gap-2">
              <Send size={15} /> {t('adminNotifications.compose.send')}
            </span>
          </Button>
        </div>
      </header>

      <div className="app-scrollbar grid min-h-0 flex-1 gap-3 overflow-y-auto xl:grid-cols-[minmax(0,1fr)_340px] xl:overflow-hidden">
        <main className="app-scrollbar min-h-0 space-y-3 overflow-y-auto">
          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.messageMode')}
            </h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(['announcement', 'notify'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setMode(value)
                    if (value === 'notify') setScheduleMode('now')
                  }}
                  className={`border-app-border flex items-start gap-3 rounded-xl border p-3 text-left ${mode === value ? 'border-primary ring-primary/20 ring-2' : 'interactive-muted'}`}
                >
                  <span className={value === 'announcement' ? 'soft-primary' : 'soft-success'}>
                    {value === 'announcement' ? <BellRing size={18} /> : <Radio size={18} />}
                  </span>
                  <span>
                    <strong className="text-app block">
                      {t(`adminNotifications.compose.mode.${value}`)}
                    </strong>
                    <span className="text-app-muted mt-1 block">
                      {t(`adminNotifications.compose.modeDescription.${value}`)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.recipientsSection')}
            </h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label>
                <span className="text-app-muted font-medium">
                  {t('adminNotifications.compose.targetAudience')}
                </span>
                <div className="mt-1">
                  <Dropdown
                    value={audienceType}
                    onChange={(value) => {
                      setAudienceType(value as NotificationAudienceType)
                      setTargetIds([])
                    }}
                    options={AUDIENCE_TYPES.map((value) => ({
                      value,
                      label: t(`adminNotifications.audienceType.${value}`),
                    }))}
                  />
                </div>
              </label>
              {scopedAudienceType && (
                <div>
                  <span className="text-app-muted font-medium">
                    {t('adminNotifications.compose.targetIds')}
                  </span>
                  <div className="mt-1">
                    <AudienceTargetPicker
                      audienceType={scopedAudienceType}
                      selectedIds={targetIds}
                      onChange={setTargetIds}
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.contentSection')}
            </h2>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {mode === 'announcement' && (
                <label>
                  <span className="text-app-muted font-medium">
                    {t('adminNotifications.compose.type')}
                  </span>
                  <input
                    value={type}
                    onChange={(event) => setType(event.target.value)}
                    className="focus-token border-app-border bg-surface text-app mt-1 w-full rounded-lg border px-3 py-2"
                  />
                </label>
              )}
              <label>
                <span className="text-app-muted font-medium">
                  {t('adminNotifications.compose.kind')}
                </span>
                <div className="mt-1">
                  <Dropdown
                    value={kind}
                    onChange={(value) => setKind(value as typeof kind)}
                    options={['INFO', 'SUCCESS', 'WARNING', 'DANGER', 'SYSTEM'].map((value) => ({
                      value,
                      label: t(`adminNotifications.kind.${value}`),
                    }))}
                  />
                </div>
              </label>
              <label>
                <span className="text-app-muted font-medium">
                  {t('adminNotifications.compose.priority')}
                </span>
                <div className="mt-1">
                  <Dropdown
                    value={priority}
                    onChange={(value) => setPriority(value as NotificationPriority)}
                    options={['NORMAL', 'IMPORTANT', 'URGENT'].map((value) => ({
                      value,
                      label: t(`adminNotifications.priority.${value}`),
                    }))}
                  />
                </div>
              </label>
            </div>
            <label className="mt-3 block">
              <span className="text-app-muted font-medium">
                {t('adminNotifications.compose.subject')}
              </span>
              <input
                value={title}
                maxLength={200}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t('adminNotifications.compose.subjectPlaceholder')}
                className="focus-token border-app-border bg-surface text-app mt-1 w-full rounded-lg border px-3 py-2"
              />
            </label>
            <label className="mt-3 block">
              <span className="text-app-muted font-medium">
                {t('adminNotifications.compose.content')}
              </span>
              <textarea
                value={content}
                maxLength={mode === 'announcement' ? 10000 : 4000}
                rows={6}
                onChange={(event) => setContent(event.target.value)}
                placeholder={t('adminNotifications.compose.contentPlaceholder')}
                className="focus-token border-app-border bg-surface text-app mt-1 w-full resize-none rounded-lg border px-3 py-2 leading-5"
              />
            </label>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <label>
                <span className="text-app-muted font-medium">
                  {t('adminNotifications.compose.targetPath')}
                </span>
                <input
                  value={targetPath}
                  onChange={(event) => setTargetPath(event.target.value)}
                  placeholder="/student/requests/..."
                  className="focus-token border-app-border bg-surface text-app mt-1 w-full rounded-lg border px-3 py-2"
                />
              </label>
              <label className="text-app flex items-center gap-2 self-end py-2 font-medium">
                <input
                  type="checkbox"
                  checked={requiresAcknowledgement}
                  onChange={(event) => setRequiresAcknowledgement(event.target.checked)}
                  className="accent-primary"
                />
                {t('adminNotifications.compose.requiresAcknowledgement')}
              </label>
            </div>
          </section>

          {mode === 'announcement' && (
            <section className="border-app-border bg-surface rounded-xl border p-4">
              <h2 className="text-app text-sm font-semibold">
                {t('adminNotifications.compose.scheduleSection')}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-4">
                {(['now', 'scheduled'] as const).map((value) => (
                  <label key={value} className="text-app flex items-center gap-2 font-medium">
                    <input
                      type="radio"
                      checked={scheduleMode === value}
                      onChange={() => setScheduleMode(value)}
                      className="accent-primary"
                    />
                    {t(
                      value === 'now'
                        ? 'adminNotifications.compose.sendNow'
                        : 'adminNotifications.compose.schedule',
                    )}
                  </label>
                ))}
                {scheduleMode === 'scheduled' && (
                  <input
                    type="datetime-local"
                    value={sendAt}
                    onChange={(event) => setSendAt(event.target.value)}
                    className="focus-token border-app-border bg-surface text-app rounded-lg border px-3 py-2"
                  />
                )}
                <label className="text-app-muted ml-auto flex items-center gap-2">
                  {t('adminNotifications.compose.expiresAt')}
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(event) => setExpiresAt(event.target.value)}
                    className="focus-token border-app-border bg-surface text-app rounded-lg border px-3 py-2"
                  />
                </label>
              </div>
            </section>
          )}
        </main>

        <aside className="app-scrollbar min-h-0 space-y-3 overflow-y-auto">
          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
              <Eye size={16} /> {t('adminNotifications.compose.previewTitle')}
            </h2>
            <div className="bg-surface-muted mt-3 rounded-lg p-3">
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="soft-primary rounded-md px-2 py-1 font-semibold">
                  {t(`adminNotifications.compose.mode.${mode}`)}
                </span>
                <span className="soft-warning rounded-md px-2 py-1 font-semibold">
                  {t(`adminNotifications.priority.${priority}`)}
                </span>
              </div>
              <p className="text-app font-semibold">
                {title || t('adminNotifications.compose.subjectPlaceholder')}
              </p>
              <p className="text-app mt-2 whitespace-pre-line leading-5">
                {content || t('adminNotifications.compose.contentPlaceholder')}
              </p>
              <div className="border-app-border text-app-muted mt-3 flex items-center gap-2 border-t pt-2">
                <Clock3 size={14} /> {t('adminNotifications.compose.previewTime')}: {previewTime}
              </div>
            </div>
          </section>

          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.quickTemplates')}
            </h2>
            <div className="mt-2 space-y-2">
              {MOCK_NOTIFICATION_TEMPLATES.slice(0, 3).map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => {
                    setTitle(t(template.titleKey))
                    setContent(t(template.descriptionKey))
                  }}
                  className="border-app-border interactive-muted flex w-full items-center gap-2 rounded-lg border p-2 text-left"
                >
                  <BellRing className="text-primary shrink-0" size={16} />
                  <span className="min-w-0">
                    <strong className="text-app block truncate">{t(template.titleKey)}</strong>
                    <span className="text-app-muted block truncate">
                      {t(template.descriptionKey)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
