import { httpClient } from './axios'

export type AvatarResponse = { avatarUrl: string | null }

/** Ảnh đại diện của chính tài khoản đang đăng nhập (mọi vai trò). */
export const avatarApi = {
  change(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return httpClient<AvatarResponse>('/auth/avatar', { method: 'POST', body: formData })
  },
  remove() {
    return httpClient<AvatarResponse>('/auth/avatar/remove', { method: 'POST' })
  },
}
