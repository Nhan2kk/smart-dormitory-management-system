import { httpClient } from '../../../common/services/axios'
import type {
  Announcement,
  AnnouncementInput,
  AnnouncementStatus,
  DirectNotifyInput,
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
      `/notifications?page=${page}&size=${size}`, { method: 'POST' },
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
}

export const announcementApi = {
  getAll(page = 0, size = 20, status?: AnnouncementStatus) {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (status) params.set('status', status)
    return httpClient<PaginatedResponse<Announcement>>(
      `/management/announcements/search?${params.toString()}`, { method: 'POST' },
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

  getDeliveryStats(id: string) {
    return httpClient<{
      recipientCount: number
      readCount: number
      unreadCount: number
      acknowledgedCount: number
    }>(`/management/announcements/${id}/delivery-stats`, { method: 'POST' })
  },
}
