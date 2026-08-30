import {
  BellRing,
  Bookmark,
  Clock3,
  Eye,
  GraduationCap,
  Save,
  Send,
  UserCog,
  UserRoundSearch,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import { Button } from '../../../common/components'
import { MOCK_NOTIFICATION_TEMPLATES } from '../../../mocks/admin-notifications.mock'

type RecipientGroup = 'admin' | 'staff' | 'students' | 'specific'

const GROUPS: Array<{
  id: RecipientGroup
  icon: typeof Users
  count: number
  tone: string
}> = [
  { id: 'admin', icon: UserCog, count: 1, tone: 'soft-primary' },
  { id: 'staff', icon: Users, count: 4, tone: 'soft-success' },
  { id: 'students', icon: GraduationCap, count: 520, tone: 'soft-accent' },
  { id: 'specific', icon: UserRoundSearch, count: 0, tone: 'soft-warning' },
]

const TEMPLATE_CLASS = {
  primary: 'soft-primary',
  success: 'soft-success',
  warning: 'soft-warning',
  accent: 'soft-accent',
} as const

export function NotificationComposePage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { notify } = useAppStore()
  const [selectedGroups, setSelectedGroups] = useState<RecipientGroup[]>(['admin', 'staff'])
  const [subject, setSubject] = useState(() => t('adminNotifications.templates.maintenance.title'))
  const [content, setContent] = useState(() =>
    t('adminNotifications.templates.maintenance.description'),
  )
  const [scheduleMode, setScheduleMode] = useState<'now' | 'scheduled'>('now')
  const [sendDate, setSendDate] = useState('2026-09-01')
  const [sendTime, setSendTime] = useState('10:00')
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const totalRecipients = useMemo(
    () =>
      GROUPS.filter((group) => selectedGroups.includes(group.id)).reduce(
        (total, group) => total + group.count,
        0,
      ),
    [selectedGroups],
  )

  const toggleGroup = (group: RecipientGroup) =>
    setSelectedGroups((current) =>
      current.includes(group) ? current.filter((item) => item !== group) : [...current, group],
    )

  const applyTemplate = (titleKey: string, descriptionKey: string) => {
    setSubject(t(titleKey))
    setContent(t(descriptionKey))
  }

  const submit = (draft: boolean) => {
    if (!draft && (!subject.trim() || !content.trim() || totalRecipients === 0)) {
      notify(t('adminNotifications.compose.validation'), 'error')
      return
    }
    notify(
      t(
        draft
          ? 'adminNotifications.compose.draftSuccess'
          : 'adminNotifications.compose.sentSuccess',
      ),
      'success',
    )
    void navigate(ROUTE_PATHS.notifications)
  }

  const previewTime =
    scheduleMode === 'now'
      ? t('adminNotifications.compose.sendNow')
      : sendDate && sendTime
        ? new Intl.DateTimeFormat(locale, {
            dateStyle: 'medium',
            timeStyle: 'short',
          }).format(new Date(`${sendDate}T${sendTime}:00+07:00`))
        : '—'

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <h1 className="text-app text-[22px] font-semibold">
          {t('adminNotifications.compose.title')}
        </h1>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => submit(true)}>
            <span className="flex items-center gap-2">
              <Save size={15} /> {t('adminNotifications.compose.saveDraft')}
            </span>
          </Button>
          <Button onClick={() => submit(false)}>
            <span className="flex items-center gap-2">
              <Send size={15} /> {t('adminNotifications.compose.send')}
            </span>
          </Button>
        </div>
      </header>

      <div className="app-scrollbar grid min-h-0 flex-1 gap-3 overflow-y-auto xl:grid-cols-[minmax(0,1fr)_320px] xl:overflow-hidden">
        <main className="app-scrollbar min-h-0 space-y-3 overflow-y-auto">
          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.recipientsSection')}
            </h2>
            <p className="text-app-muted mt-3 font-medium">
              {t('adminNotifications.compose.targetAudience')}
            </p>
            <div className="mt-2 grid gap-2 md:grid-cols-2 2xl:grid-cols-4">
              {GROUPS.map(({ id, icon: Icon, count, tone }) => {
                const selected = selectedGroups.includes(id)
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGroup(id)}
                    className={`border-app-border flex items-center gap-3 rounded-xl border p-3 text-left transition ${selected ? 'border-primary ring-primary/20 ring-2' : 'interactive-muted'}`}
                  >
                    <span className={`${tone} grid h-9 w-9 shrink-0 place-items-center rounded-lg`}>
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0">
                      <strong className="text-app block">
                        {t(`adminNotifications.compose.groups.${id}`)}
                      </strong>
                      <span className="text-app-muted line-clamp-1">
                        {t(`adminNotifications.compose.groupDescriptions.${id}`)}
                      </span>
                      {count > 0 && <span className="text-primary font-semibold">{count}</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.contentSection')}
            </h2>
            <label className="mt-3 block">
              <span className="text-app-muted font-medium">
                {t('adminNotifications.compose.subject')}
              </span>
              <input
                value={subject}
                maxLength={150}
                onChange={(event) => setSubject(event.target.value)}
                placeholder={t('adminNotifications.compose.subjectPlaceholder')}
                className="focus-token border-app-border bg-surface text-app mt-1 w-full rounded-lg border px-3 py-2"
              />
              <span className="text-app-muted mt-1 block text-right">{subject.length}/150</span>
            </label>
            <label className="mt-2 block">
              <span className="text-app-muted font-medium">
                {t('adminNotifications.compose.content')}
              </span>
              <textarea
                value={content}
                maxLength={2000}
                rows={5}
                onChange={(event) => setContent(event.target.value)}
                placeholder={t('adminNotifications.compose.contentPlaceholder')}
                className="focus-token border-app-border bg-surface text-app mt-1 w-full resize-none rounded-lg border px-3 py-2 leading-5"
              />
              <span className="text-app-muted mt-1 block text-right">{content.length}/2000</span>
            </label>
          </section>

          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.scheduleSection')}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              {(['now', 'scheduled'] as const).map((mode) => (
                <label key={mode} className="text-app flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    checked={scheduleMode === mode}
                    onChange={() => setScheduleMode(mode)}
                    className="accent-primary"
                  />
                  {t(
                    mode === 'now'
                      ? 'adminNotifications.compose.sendNow'
                      : 'adminNotifications.compose.schedule',
                  )}
                </label>
              ))}
              {scheduleMode === 'scheduled' && (
                <>
                  <input
                    type="date"
                    value={sendDate}
                    onChange={(event) => setSendDate(event.target.value)}
                    className="focus-token border-app-border bg-surface text-app rounded-lg border px-3 py-2"
                  />
                  <input
                    type="time"
                    value={sendTime}
                    onChange={(event) => setSendTime(event.target.value)}
                    className="focus-token border-app-border bg-surface text-app rounded-lg border px-3 py-2"
                  />
                </>
              )}
            </div>
          </section>
        </main>

        <aside className="app-scrollbar min-h-0 space-y-3 overflow-y-auto">
          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.expectedRecipients')}
            </h2>
            <dl className="mt-3 space-y-2">
              {GROUPS.filter((group) => selectedGroups.includes(group.id)).map((group) => (
                <div
                  key={group.id}
                  className="border-app-border flex justify-between gap-3 border-b pb-2"
                >
                  <dt className="text-app-muted">
                    {t(`adminNotifications.compose.groups.${group.id}`)}
                  </dt>
                  <dd className="text-app font-semibold">{group.count}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-3 pt-1">
                <dt className="text-app font-semibold">
                  {t('adminNotifications.compose.totalRecipients')}
                </dt>
                <dd className="text-primary font-semibold">{totalRecipients}</dd>
              </div>
            </dl>
          </section>

          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
              <Eye size={16} /> {t('adminNotifications.compose.previewTitle')}
            </h2>
            <div className="bg-surface-muted mt-3 rounded-lg p-3">
              <p className="text-app font-semibold">
                {subject || t('adminNotifications.compose.subjectPlaceholder')}
              </p>
              <p className="text-app-muted mt-3">
                {t('adminNotifications.compose.previewGreeting')}
              </p>
              <p className="text-app mt-2 whitespace-pre-line leading-5">
                {content || t('adminNotifications.compose.contentPlaceholder')}
              </p>
              <p className="text-app-muted mt-3 whitespace-pre-line">
                {t('adminNotifications.compose.previewSignature')}
              </p>
              <div className="border-app-border text-app-muted mt-3 flex items-center gap-2 border-t pt-2">
                <Clock3 size={14} /> {t('adminNotifications.compose.previewTime')}: {previewTime}
              </div>
            </div>
          </section>

          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
              <Bookmark size={16} /> {t('adminNotifications.compose.quickTemplates')}
            </h2>
            <div className="mt-2 space-y-2">
              {MOCK_NOTIFICATION_TEMPLATES.slice(0, 3).map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => applyTemplate(template.titleKey, template.descriptionKey)}
                  className="border-app-border interactive-muted flex w-full items-center gap-2 rounded-lg border p-2 text-left"
                >
                  <span
                    className={`${TEMPLATE_CLASS[template.tone]} grid h-8 w-8 shrink-0 place-items-center rounded-lg`}
                  >
                    <BellRing size={15} />
                  </span>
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
