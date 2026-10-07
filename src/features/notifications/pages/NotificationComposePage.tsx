import {
  BellRing,
  BriefcaseBusiness,
  Building2,
  Clock3,
  DoorOpen,
  GraduationCap,
  Layers,
  Loader2,
  Radio,
  Save,
  Send,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { Button, Dropdown } from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import type {
  AudiencePreview,
  NotificationAudienceType,
  NotificationKind,
  NotificationPriority,
} from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'
import { localizeSystemText } from '../../../common/utils/system-text'
import { announcementApi, notifyApi } from '../api/notification.api'
import { AudienceTargetPicker } from '../components/AudienceTargetPicker'
import { NOTIFICATION_TEMPLATES, NOTIFICATION_TYPES } from '../constants/notification-templates'

type MessageMode = 'announcement' | 'notify'
type Kind = Uppercase<NotificationKind>

const AUDIENCES: { type: NotificationAudienceType; icon: LucideIcon }[] = [
  { type: 'ALL_STUDENTS', icon: GraduationCap },
  { type: 'ALL_STAFF', icon: BriefcaseBusiness },
  { type: 'USERS', icon: UserRound },
  { type: 'BUILDINGS', icon: Building2 },
  { type: 'FLOORS', icon: Layers },
  { type: 'ROOMS', icon: DoorOpen },
]
const STUDENT_AUDIENCES: NotificationAudienceType[] = [
  'ALL_STUDENTS',
  'BUILDINGS',
  'FLOORS',
  'ROOMS',
]
const KINDS: Kind[] = ['INFO', 'SUCCESS', 'WARNING', 'DANGER', 'SYSTEM']
const PRIORITIES: NotificationPriority[] = ['NORMAL', 'IMPORTANT', 'URGENT']
const KIND_TONES: Record<Kind, string> = {
  INFO: 'soft-primary',
  SUCCESS: 'soft-success',
  WARNING: 'soft-warning',
  DANGER: 'soft-danger',
  SYSTEM: 'soft-primary',
}
const PRIORITY_TONES: Record<NotificationPriority, string> = {
  NORMAL: 'soft-primary',
  IMPORTANT: 'soft-warning',
  URGENT: 'soft-danger',
}
// Nội dung thông báo tối đa 300 ký tự (khớp giới hạn ở server).
const CONTENT_LIMIT = 300

function Field({
  label,
  children,
  className = '',
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-app-muted font-medium">{label}</span>
      {children}
    </label>
  )
}

const INPUT =
  'focus-token border-app-border bg-surface text-app h-10 w-full min-w-0 rounded-lg border px-3'

/**
 * Soạn và gửi thông báo từ admin / nhân viên tới sinh viên hoặc nhân viên.
 *
 * Toàn bộ màn nằm gọn trong một khung hình (không cuộn trang): ô nội dung tự giãn theo chiều cao
 * còn lại, danh sách chọn người nhận và mẫu nhanh mở dạng lớp nổi.
 */
export function NotificationComposePage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const canManage = hasPermission(user, PERMISSIONS.NOTIFICATION_MANAGE)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const [mode, setMode] = useState<MessageMode>('announcement')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [type, setType] = useState<string>('GENERAL')
  const [kind, setKind] = useState<Kind>('INFO')
  const [priority, setPriority] = useState<NotificationPriority>('NORMAL')
  const [audienceType, setAudienceType] = useState<NotificationAudienceType>('ALL_STUDENTS')
  const [targetIds, setTargetIds] = useState<string[]>([])
  const [targetPath, setTargetPath] = useState('')
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(false)
  const [scheduleMode, setScheduleMode] = useState<'now' | 'scheduled'>('now')
  const [sendAt, setSendAt] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [preview, setPreview] = useState<AudiencePreview | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewFailed, setPreviewFailed] = useState(false)

  const scopedAudienceType =
    audienceType === 'ALL_STUDENTS' || audienceType === 'ALL_STAFF' ? null : audienceType
  const isAnnouncement = mode === 'announcement'
  const scheduled = isAnnouncement && scheduleMode === 'scheduled'

  // Số người nhận dự kiến, cập nhật mỗi khi đổi phạm vi.
  useEffect(() => {
    if (scopedAudienceType && targetIds.length === 0) return
    let active = true
    const timer = window.setTimeout(() => {
      setPreviewLoading(true)
      notifyApi
        .previewAudience({ type: audienceType, targetIds })
        .then((result) => {
          if (!active) return
          setPreview(result)
          setPreviewFailed(false)
        })
        .catch(() => {
          if (!active) return
          setPreview(null)
          setPreviewFailed(true)
        })
        .finally(() => {
          if (active) setPreviewLoading(false)
        })
    }, 300)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [audienceType, scopedAudienceType, targetIds])

  const changeAudience = (value: NotificationAudienceType) => {
    setAudienceType(value)
    setTargetIds([])
    setPreview(null)
    setPreviewFailed(false)
  }

  const resetForm = () => {
    setTitle('')
    setContent('')
    setTargetPath('')
    setRequiresAcknowledgement(false)
    setScheduleMode('now')
    setSendAt('')
    setExpiresAt('')
  }

  const validate = () => {
    if (!title.trim() || !content.trim()) return t('adminNotifications.compose.validation')
    if (scopedAudienceType && targetIds.length === 0) {
      return t('adminNotifications.compose.targetIdsRequired')
    }
    if (preview && preview.recipientCount === 0) return t('adminNotifications.compose.noRecipients')
    const path = targetPath.trim()
    if (path && (!path.startsWith('/') || path.startsWith('//'))) {
      return t('adminNotifications.compose.invalidPath')
    }
    if (path && STUDENT_AUDIENCES.includes(audienceType) && !path.startsWith('/student/')) {
      return t('adminNotifications.compose.studentPathRequired')
    }
    if (path.startsWith('/student/') && audienceType === 'ALL_STAFF') {
      return t('adminNotifications.compose.staffPathRequired')
    }
    if (scheduled && !sendAt) return t('adminNotifications.compose.scheduleRequired')
    if (scheduled && Date.parse(sendAt) <= Date.now()) {
      return t('adminNotifications.compose.scheduleFuture')
    }
    if (isAnnouncement && expiresAt) {
      const expires = Date.parse(expiresAt)
      if (expires <= Date.now() || (scheduled && sendAt && expires <= Date.parse(sendAt))) {
        return t('adminNotifications.compose.expiresAfterSend')
      }
    }
    return null
  }

  const submit = async (draft: boolean) => {
    const validationError = validate()
    if (validationError) {
      notify(validationError, 'error')
      return
    }
    const common = {
      title: title.trim(),
      content: content.trim(),
      kind,
      priority,
      audience: { type: audienceType, targetIds },
      requiresAcknowledgement,
      targetPath: targetPath.trim() || null,
    }
    setSubmitting(true)
    try {
      if (mode === 'notify') {
        const response = await notifyApi.create(common)
        notify(
          t('adminNotifications.compose.notifySentSuccess', { count: response.recipientCount }),
          'success',
        )
      } else {
        const announcement = await announcementApi.create({
          ...common,
          type,
          attachments: [],
          scheduledAt: scheduled && sendAt ? new Date(sendAt).toISOString() : null,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        })
        if (!draft) await announcementApi.publish(announcement.id)
        notify(
          t(
            draft
              ? 'adminNotifications.compose.announcementDraftSuccess'
              : scheduled
                ? 'adminNotifications.compose.announcementScheduledSuccess'
                : 'adminNotifications.compose.announcementSentSuccess',
          ),
          'success',
        )
      }
      // Người chỉ có quyền gửi (không có quyền quản lý) ở lại màn soạn với form trống.
      if (canManage) void navigate(ROUTE_PATHS.notificationManagement)
      else resetForm()
    } catch (error) {
      notify(
        error instanceof Error ? localizeSystemText(error.message, t) : t('common.unknownError'),
        'error',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const applyTemplate = (id: string) => {
    const template = NOTIFICATION_TEMPLATES.find((item) => item.id === id)
    if (!template) return
    setTitle(t(template.titleKey))
    setContent(t(template.bodyKey))
    setType(template.type)
    setKind(template.kind)
    setPriority(template.priority)
  }

  const previewTime = scheduled
    ? sendAt
      ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(
          new Date(sendAt),
        )
      : '—'
    : t('adminNotifications.compose.sendNow')
  const recipientCount =
    scopedAudienceType && targetIds.length === 0 ? null : (preview?.recipientCount ?? null)

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <h1 className="text-app shrink-0 text-[22px] font-semibold">
            {t('adminNotifications.compose.title')}
          </h1>
          <div className="bg-surface-muted hidden rounded-lg p-1 md:flex" role="tablist">
            {(['announcement', 'notify'] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={mode === value}
                title={t(`adminNotifications.compose.modeDescription.${value}`)}
                onClick={() => {
                  setMode(value)
                  if (value === 'notify') setScheduleMode('now')
                }}
                className={`flex items-center gap-2 rounded-md px-3 py-1.5 font-medium ${mode === value ? 'bg-surface text-app shadow-sm' : 'text-app-muted'}`}
              >
                {value === 'announcement' ? <BellRing size={15} /> : <Radio size={15} />}
                {t(`adminNotifications.compose.mode.${value}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {isAnnouncement && (
            <Button variant="secondary" disabled={submitting} onClick={() => void submit(true)}>
              <span className="flex items-center gap-2">
                <Save size={15} /> {t('adminNotifications.compose.saveDraft')}
              </span>
            </Button>
          )}
          <Button disabled={submitting} onClick={() => void submit(false)}>
            <span className="flex items-center gap-2">
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {t(
                scheduled
                  ? 'adminNotifications.compose.scheduleSend'
                  : 'adminNotifications.compose.send',
              )}
            </span>
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="border-app-border bg-surface flex min-h-0 flex-col gap-3 rounded-xl border p-4">
          <p className="text-app-muted md:hidden">
            {t(`adminNotifications.compose.modeDescription.${mode}`)}
          </p>

          <div className="flex shrink-0 flex-col gap-2">
            <span className="text-app-muted font-medium">
              {t('adminNotifications.compose.targetAudience')}
            </span>
            <div className="grid grid-cols-3 gap-1.5 min-[1360px]:grid-cols-6">
              {AUDIENCES.map(({ type: value, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => changeAudience(value)}
                  aria-pressed={audienceType === value}
                  title={t(`adminNotifications.audienceType.${value}`)}
                  className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg border px-2 font-medium ${audienceType === value ? 'border-secondary bg-secondary/15 text-primary' : 'border-app-border text-app-muted interactive-muted'}`}
                >
                  <Icon size={15} className="shrink-0" />
                  <span className="truncate">{t(`adminNotifications.audienceShort.${value}`)}</span>
                </button>
              ))}
            </div>
            {scopedAudienceType && (
              <AudienceTargetPicker
                key={scopedAudienceType}
                audienceType={scopedAudienceType}
                selectedIds={targetIds}
                onChange={setTargetIds}
              />
            )}
          </div>

          <div
            className={`grid shrink-0 gap-3 ${isAnnouncement ? 'md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]' : 'md:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]'}`}
          >
            <Field label={t('adminNotifications.compose.subject')}>
              <input
                value={title}
                maxLength={200}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t('adminNotifications.compose.subjectPlaceholder')}
                className={INPUT}
              />
            </Field>
            {isAnnouncement && (
              <Field label={t('adminNotifications.compose.type')}>
                <Dropdown
                  value={type}
                  onChange={setType}
                  options={NOTIFICATION_TYPES.map((value) => ({
                    value,
                    label: t(`adminNotifications.compose.types.${value}`),
                  }))}
                />
              </Field>
            )}
            <Field label={t('adminNotifications.compose.kind')}>
              <Dropdown
                value={kind}
                onChange={(value) => setKind(value as Kind)}
                options={KINDS.map((value) => ({
                  value,
                  label: t(`adminNotifications.kind.${value}`),
                }))}
              />
            </Field>
            <Field label={t('adminNotifications.compose.priority')}>
              <Dropdown
                value={priority}
                onChange={(value) => setPriority(value as NotificationPriority)}
                options={PRIORITIES.map((value) => ({
                  value,
                  label: t(`adminNotifications.priority.${value}`),
                }))}
              />
            </Field>
          </div>

          <label className="flex min-h-[120px] flex-1 flex-col gap-1">
            <span className="text-app-muted flex items-center justify-between font-medium">
              {t('adminNotifications.compose.content')}
              <span className="font-normal">
                {content.length}/{CONTENT_LIMIT}
              </span>
            </span>
            <textarea
              value={content}
              maxLength={CONTENT_LIMIT}
              onChange={(event) => setContent(event.target.value)}
              placeholder={t('adminNotifications.compose.contentPlaceholder')}
              className="focus-token border-app-border bg-surface text-app min-h-0 w-full flex-1 resize-none rounded-lg border px-3 py-2 leading-5"
            />
          </label>

          <div
            className={`grid shrink-0 items-end gap-3 ${isAnnouncement ? 'md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_minmax(0,1fr)]' : 'md:grid-cols-[minmax(0,1fr)_auto]'}`}
          >
            <Field label={t('adminNotifications.compose.targetPath')}>
              <input
                value={targetPath}
                onChange={(event) => setTargetPath(event.target.value)}
                placeholder={
                  STUDENT_AUDIENCES.includes(audienceType) ? '/student/...' : '/notifications'
                }
                className={INPUT}
              />
            </Field>
            {isAnnouncement && (
              <Field label={t('adminNotifications.compose.scheduleSection')}>
                <div className="bg-surface-muted flex h-10 shrink-0 items-center rounded-lg p-1">
                  {(['now', 'scheduled'] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={scheduleMode === value}
                      onClick={() => setScheduleMode(value)}
                      className={`h-full rounded-md px-2.5 font-medium whitespace-nowrap ${scheduleMode === value ? 'bg-surface text-app shadow-sm' : 'text-app-muted'}`}
                    >
                      {t(
                        value === 'now'
                          ? 'adminNotifications.compose.sendNow'
                          : 'adminNotifications.compose.schedule',
                      )}
                    </button>
                  ))}
                </div>
              </Field>
            )}
            {isAnnouncement && (
              // Luôn giữ chỗ cho ô thời gian để bố cục không nhảy khi đổi "Gửi ngay" / "Hẹn giờ".
              <Field label={t('adminNotifications.compose.sendAt')}>
                <input
                  type="datetime-local"
                  value={sendAt}
                  disabled={!scheduled}
                  onChange={(event) => setSendAt(event.target.value)}
                  className={`${INPUT} disabled:opacity-50`}
                />
              </Field>
            )}
            {isAnnouncement && (
              <Field label={t('adminNotifications.compose.expiresAt')}>
                <input
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(event) => setExpiresAt(event.target.value)}
                  className={INPUT}
                />
              </Field>
            )}
            <label
              className={`text-app flex h-10 items-center gap-2 font-medium ${isAnnouncement ? 'md:col-span-4' : ''}`}
            >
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

        <aside className="flex min-h-0 flex-col gap-3">
          <section className="border-app-border bg-surface shrink-0 rounded-xl border p-4">
            <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
              <Users size={16} /> {t('adminNotifications.compose.expectedRecipients')}
            </h2>
            <div className="mt-2 flex items-baseline gap-2">
              {previewLoading ? (
                <Loader2 size={20} className="text-primary animate-spin" />
              ) : (
                <strong
                  className={`text-[28px] leading-none ${recipientCount === 0 ? 'text-danger' : 'text-app'}`}
                >
                  {recipientCount ?? '—'}
                </strong>
              )}
              <span className="text-app-muted">{t('adminNotifications.compose.people')}</span>
            </div>
            <p className="text-app-muted mt-1">
              {previewFailed
                ? t('adminNotifications.compose.previewFailed')
                : recipientCount === null
                  ? t('adminNotifications.compose.pickTargetsFirst')
                  : recipientCount === 0
                    ? t('adminNotifications.compose.noRecipients')
                    : t('adminNotifications.compose.recipientBreakdown', {
                        students: preview?.studentCount ?? 0,
                        staff: preview?.staffCount ?? 0,
                      })}
            </p>
          </section>

          <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {t('adminNotifications.compose.previewTitle')}
            </h2>
            <div className="bg-surface-muted mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg p-3">
              <div className="mb-2 flex shrink-0 flex-wrap gap-1.5">
                <span className={`${KIND_TONES[kind]} status-badge`}>
                  {t(`adminNotifications.kind.${kind}`)}
                </span>
                <span className={`${PRIORITY_TONES[priority]} status-badge`}>
                  {t(`adminNotifications.priority.${priority}`)}
                </span>
              </div>
              <p className="text-app shrink-0 font-semibold break-words">
                {title || t('adminNotifications.compose.subjectPlaceholder')}
              </p>
              <p className="text-app mt-2 min-h-0 flex-1 overflow-hidden leading-5 break-words whitespace-pre-line">
                {content || t('adminNotifications.compose.contentPlaceholder')}
              </p>
              {requiresAcknowledgement && (
                <span className="soft-primary mt-2 shrink-0 self-start rounded-md px-2 py-1 font-medium">
                  {t('notifications.acknowledge')}
                </span>
              )}
              <div className="border-app-border text-app-muted mt-2 flex shrink-0 items-center gap-2 border-t pt-2">
                <Clock3 size={14} /> {t('adminNotifications.compose.previewTime')}: {previewTime}
              </div>
            </div>
          </section>

          <section className="border-app-border bg-surface shrink-0 rounded-xl border p-4">
            <Field label={t('adminNotifications.compose.quickTemplates')}>
              <Dropdown
                value=""
                placeholder={t('adminNotifications.compose.pickTemplate')}
                onChange={applyTemplate}
                placement="top"
                options={NOTIFICATION_TEMPLATES.map((template) => ({
                  value: template.id,
                  label: t(template.titleKey),
                }))}
              />
            </Field>
          </section>
        </aside>
      </div>
    </div>
  )
}
