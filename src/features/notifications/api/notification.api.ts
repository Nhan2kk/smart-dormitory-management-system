import { httpClient } from '../../../common/services/axios'
import type { ListSortQuery } from '../../../common/utils/search-body'
import type {
  Announcement,
  AnnouncementInput,
  AnnouncementRecipient,
  AnnouncementStatus,
  AudiencePreview,
  DirectNotifyInput,
  NotificationAudience,
  NotificationAudienceType,
  NotificationRecipientGroup,
  NotificationTargetOption,
  NotifyApiResponse,
  PaginatedResponse,
} from '../../../common/types'

export type NotifyDispatchResponse = {
  sourceId: string
  recipientCount: number
}

export const notifyApi = {
  getMine(page = 0, size = 100) {
    return httpClient<PaginatedResponse<NotifyApiResponse>>(
      `/notifications?page=${page}&size=${size}`,
      { method: 'POST' },
    )
  },

  getUnreadCount() {
    return httpClient<{ unreadCount: number }>('/notifications/unread-count', { method: 'POST' })
  },

  markAsRead(id: string) {
    return httpClient<NotifyApiResponse>(`/notifications/${id}/read`, { method: 'POST' })
  },

  markAllAsRead() {
    return httpClient<{ updatedCount: number }>('/notifications/read-all', { method: 'POST' })
  },

  acknowledge(id: string) {
    return httpClient<NotifyApiResponse>(`/notifications/${id}/acknowledgement`, {
      method: 'POST',
    })
  },

  create(input: DirectNotifyInput) {
    return httpClient<NotifyDispatchResponse>('/management/notifications', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  /** Tìm người dùng / tòa / tầng / phòng để chọn làm người nhận (chỉ cần quyền gửi thông báo). */
  searchTargets(
    type: NotificationAudienceType,
    keyword: string,
    group?: NotificationRecipientGroup,
  ) {
    return httpClient<NotificationTargetOption[]>('/management/notifications/targets/search', {
      method: 'POST',
      body: JSON.stringify({ type, keyword, group }),
    })
  },

  /** Nhãn hiển thị của các đối tượng đã chọn theo id (khi gửi lại / sửa thông báo cũ). */
  resolveTargets(type: NotificationAudienceType, ids: string[]) {
    return httpClient<NotificationTargetOption[]>('/management/notifications/targets/resolve', {
      method: 'POST',
      body: JSON.stringify({ type, ids }),
    })
  },

  /** Số người sẽ nhận với phạm vi đã chọn (chưa gửi). */
  previewAudience(audience: NotificationAudience) {
    return httpClient<AudiencePreview>('/management/notifications/audience/preview', {
      method: 'POST',
      body: JSON.stringify(audience),
    })
  },
}

export const announcementApi = {
  getAll(page = 0, size = 20, status?: AnnouncementStatus, sort?: ListSortQuery) {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (status) params.set('status', status)
    if (sort?.sortBy) params.set('sortBy', sort.sortBy)
    if (sort?.sortDirection) params.set('sortDirection', sort.sortDirection)
    return httpClient<PaginatedResponse<Announcement>>(
      `/management/announcements/search?${params.toString()}`,
      { method: 'POST' },
    )
  },

  getById(id: string) {
    return httpClient<Announcement>(`/management/announcements/${id}/detail`, { method: 'POST' })
  },

  create(input: AnnouncementInput) {
    return httpClient<Announcement>('/management/announcements/create', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(id: string, input: AnnouncementInput) {
    return httpClient<Announcement>(`/management/announcements/${id}/update`, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  publish(id: string) {
    return httpClient<Announcement>(`/management/announcements/${id}/publish`, { method: 'POST' })
  },

  cancel(id: string) {
    return httpClient<Announcement>(`/management/announcements/${id}/cancel`, { method: 'POST' })
  },

  /** Dừng lặp lại: không gửi thêm lần nào, các lần đã gửi giữ nguyên. */
  stopRecurrence(id: string) {
    return httpClient<Announcement>(`/management/announcements/${id}/stop-recurrence`, {
      method: 'POST',
    })
  },

  /** Người nhận (mã, họ tên, đã đọc); thông báo chưa gửi trả người sẽ nhận. */
  getRecipients(id: string, page = 0, size = 20, sort?: ListSortQuery) {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (sort?.sortBy) params.set('sortBy', sort.sortBy)
    if (sort?.sortDirection) params.set('sortDirection', sort.sortDirection)
    return httpClient<PaginatedResponse<AnnouncementRecipient>>(
      `/management/announcements/${id}/recipients?${params.toString()}`,
      { method: 'POST' },
    )
  },

  getDeliveryStats(id: string) {
    return httpClient<{
      recipientCount: number
      readCount: number
      unreadCount: number
      acknowledgedCount: number
    }>(`/management/announcements/${id}/delivery-stats`, { method: 'POST' })
  },
}
