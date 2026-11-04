import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../app/store'
import { useAuthStore } from '../../app/store/auth.store'
import { avatarApi } from '../services/avatar.api'

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 2 * 1024 * 1024

/**
 * Đổi / gỡ ảnh đại diện của tài khoản đang đăng nhập.
 * Thành công thì cập nhật luôn user trong phiên đăng nhập, nên mọi nơi đọc `user.avatarUrl` đổi theo ngay.
 * Lỗi báo bằng toast.
 */
export function useAvatarChange() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { session, setSession } = useAuthStore()
  const [busy, setBusy] = useState(false)

  const apply = useCallback(
    (avatarUrl: string | null) => {
      if (session) setSession({ ...session, user: { ...session.user, avatarUrl } })
    },
    [session, setSession],
  )

  const upload = useCallback(
    async (file: File) => {
      if (!ACCEPT.includes(file.type)) {
        notify(t('avatar.invalidType'), 'error')
        return
      }
      if (file.size > MAX_BYTES) {
        notify(t('avatar.tooLarge'), 'error')
        return
      }
      setBusy(true)
      try {
        apply((await avatarApi.change(file)).avatarUrl)
        notify(t('avatar.updated'), 'success')
      } catch (error) {
        notify(error instanceof Error ? error.message : t('avatar.failed'), 'error')
      } finally {
        setBusy(false)
      }
    },
    [apply, notify, t],
  )

  /** Mở hộp chọn ảnh của trình duyệt. */
  const pick = useCallback(() => {
    if (busy) return
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = ACCEPT.join(',')
    input.onchange = () => {
      const file = input.files?.[0]
      if (file) void upload(file)
    }
    input.click()
  }, [busy, upload])

  const remove = useCallback(async () => {
    if (busy) return
    setBusy(true)
    try {
      apply((await avatarApi.remove()).avatarUrl)
      notify(t('avatar.removed'), 'success')
    } catch (error) {
      notify(error instanceof Error ? error.message : t('avatar.failed'), 'error')
    } finally {
      setBusy(false)
    }
  }, [apply, busy, notify, t])

  return { avatarUrl: session?.user.avatarUrl ?? null, busy, pick, remove }
}
