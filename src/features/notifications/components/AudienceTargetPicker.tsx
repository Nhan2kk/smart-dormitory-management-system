import { Check, ChevronDown, Loader2, Search, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { FloatingLayer } from '../../../common/components'
import type {
  NotificationAudienceType,
  NotificationRecipientGroup,
  NotificationTargetOption,
} from '../../../common/types'
import { localizeSystemText } from '../../../common/utils/system-text'
import { notifyApi } from '../api/notification.api'

type ScopedAudienceType = Exclude<NotificationAudienceType, 'ALL_STUDENTS' | 'ALL_STAFF'>

type AudienceTargetPickerProps = {
  audienceType: ScopedAudienceType
  selectedIds: string[]
  onChange: (ids: string[]) => void
}

const VISIBLE_CHIPS = 3

/**
 * Chọn người nhận cụ thể (sinh viên / nhân viên) hoặc tòa / tầng / phòng.
 *
 * Danh sách hiện trong lớp nổi nên màn soạn không đổi chiều cao; dữ liệu lấy từ
 * ``/management/notifications/targets/search`` (chỉ cần quyền gửi thông báo).
 */
export function AudienceTargetPicker({
  audienceType,
  selectedIds,
  onChange,
}: AudienceTargetPickerProps) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [group, setGroup] = useState<NotificationRecipientGroup>('STUDENTS')
  const [options, setOptions] = useState<NotificationTargetOption[]>([])
  const [labels, setLabels] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    let active = true
    const timer = window.setTimeout(() => {
      setLoading(true)
      notifyApi
        .searchTargets(audienceType, keyword.trim(), audienceType === 'USERS' ? group : undefined)
        .then((result) => {
          if (!active) return
          setOptions(result)
        })
        .catch((caught: unknown) => {
          if (!active) return
          // Lỗi mạng (TypeError của fetch) hiện thông báo chung; lỗi từ server hiện đúng nội dung.
          setOptions([])
          notify(
            caught instanceof Error && !(caught instanceof TypeError)
              ? localizeSystemText(caught.message, t)
              : t('adminNotifications.compose.targetLoadError'),
            'error',
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 250)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [audienceType, group, keyword, notify, open, t])

  // Id đã chọn sẵn (gửi lại / sửa thông báo cũ) chưa có nhãn: hỏi server tên hiển thị.
  const unlabeled = selectedIds.filter((id) => !(id in labels))
  const unlabeledKey = unlabeled.join(',')
  useEffect(() => {
    if (!unlabeledKey) return
    let active = true
    const ids = unlabeledKey.split(',')
    notifyApi
      .resolveTargets(audienceType, ids)
      .then((result) => {
        if (!active) return
        setLabels((current) => {
          const next = { ...current }
          // Id không còn tồn tại vẫn ghi lại để không hỏi lại mãi.
          for (const id of ids) next[id] = current[id] ?? id.slice(0, 8)
          for (const option of result) next[option.id] = option.label
          return next
        })
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [audienceType, unlabeledKey])

  const toggle = (option: NotificationTargetOption) => {
    setLabels((current) => ({ ...current, [option.id]: option.label }))
    onChange(
      selectedIds.includes(option.id)
        ? selectedIds.filter((id) => id !== option.id)
        : [...selectedIds, option.id],
    )
  }

  const chips = selectedIds.slice(0, VISIBLE_CHIPS)
  const hidden = selectedIds.length - chips.length

  return (
    <div className="min-w-0">
      <button
        ref={setAnchor}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="border-app-border bg-surface flex h-10 w-full min-w-0 items-center gap-2 rounded-lg border px-3 text-left"
      >
        <span className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
          {selectedIds.length === 0 ? (
            <span className="text-app-muted truncate">
              {t(`adminNotifications.compose.pickPlaceholder.${audienceType}`)}
            </span>
          ) : (
            <>
              {chips.map((id) => (
                <span
                  key={id}
                  className="soft-primary flex max-w-[140px] shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-medium"
                >
                  <span className="truncate">{labels[id] ?? id.slice(0, 8)}</span>
                  <X
                    size={12}
                    className="shrink-0 cursor-pointer"
                    onClick={(event) => {
                      event.stopPropagation()
                      onChange(selectedIds.filter((selectedId) => selectedId !== id))
                    }}
                  />
                </span>
              ))}
              {hidden > 0 && <span className="text-app-muted shrink-0">+{hidden}</span>}
            </>
          )}
        </span>
        <ChevronDown
          size={14}
          className={`text-app-muted shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <FloatingLayer
        anchor={anchor}
        open={open}
        onClose={close}
        placement="bottom-start"
        matchAnchorWidth
        className="flex max-h-80 min-w-[320px] flex-col overflow-hidden p-2"
      >
        <div className="flex shrink-0 flex-col gap-2">
          {audienceType === 'USERS' && (
            <div className="bg-surface-muted grid grid-cols-2 gap-1 rounded-lg p-1">
              {(['STUDENTS', 'STAFF'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setGroup(value)}
                  className={`rounded-md px-2 py-1 font-medium ${group === value ? 'bg-surface text-app shadow-sm' : 'text-app-muted'}`}
                >
                  {t(`adminNotifications.compose.recipientGroups.${value}`)}
                </button>
              ))}
            </div>
          )}
          <label className="focus-group border-app-border bg-surface flex items-center rounded-lg border px-2">
            <Search className="text-app-muted shrink-0" size={15} />
            <input
              autoFocus
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={t('adminNotifications.compose.searchTargets')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-1.5 outline-none"
            />
            {loading && <Loader2 className="text-primary animate-spin" size={15} />}
          </label>
        </div>

        <div role="listbox" className="app-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto">
          {!loading && options.length === 0 ? (
            <p className="text-app-muted p-3 text-center">
              {t('adminNotifications.compose.noTargets')}
            </p>
          ) : (
            options.map((option) => {
              const checked = selectedIds.includes(option.id)
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={checked}
                  onClick={() => toggle(option)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left ${checked ? 'bg-accent/20' : 'hover:bg-secondary/25'}`}
                >
                  <span
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded border ${checked ? 'border-primary bg-primary text-on-primary' : 'border-app-border'}`}
                  >
                    {checked && <Check size={11} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="text-app block truncate font-medium">{option.label}</span>
                    {option.detail && (
                      <span className="text-app-muted block truncate text-[12px]">
                        {option.detail}
                      </span>
                    )}
                  </span>
                  {option.residentCount !== null && (
                    <span className="text-app-muted shrink-0 text-[12px]">
                      {t('adminNotifications.compose.residents', { count: option.residentCount })}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>

        <div className="border-app-border text-app-muted mt-2 flex shrink-0 items-center justify-between border-t pt-2">
          <span>
            {t('adminNotifications.compose.selectedTargets', { count: selectedIds.length })}
          </span>
          {selectedIds.length > 0 && (
            <button type="button" onClick={() => onChange([])} className="text-primary font-medium">
              {t('adminNotifications.compose.clearSelection')}
            </button>
          )}
        </div>
      </FloatingLayer>
    </div>
  )
}
