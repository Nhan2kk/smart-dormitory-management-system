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
    return httpClient<PaginatedResponse<NotifyApiResponse>>(`/notifies/me?page=${page}&size=${size}`)
  },

  getUnreadCount() {
    return httpClient<{ unreadCount: number }>('/notifies/me/unread-count')
  },

  markAsRead(id: string) {
    return httpClient<NotifyApiResponse>(`/notifies/me/${id}/read`, { method: 'PATCH' })
  },

  markAllAsRead() {
    return httpClient<{ updatedCount: number }>('/notifies/me/read-all', { method: 'PATCH' })
  },

  acknowledge(id: string) {
    return httpClient<NotifyApiResponse>(`/notifies/me/${id}/acknowledge`, { method: 'PATCH' })
  },

  create(input: DirectNotifyInput) {
    return httpClient<NotifyDispatchResponse>('/notifies', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
}

export const announcementApi = {
  getAll(page = 0, size = 20, status?: AnnouncementStatus) {
    const params = new URLSearchParams({ page: String(page), size: String(size) })
    if (status) params.set('status', status)
    return httpClient<PaginatedResponse<Announcement>>(`/announcements?${params.toString()}`)
  },

  getById(id: string) {
    return httpClient<Announcement>(`/announcements/${id}`)
  },

  create(input: AnnouncementInput) {
    return httpClient<Announcement>('/announcements', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(id: string, input: AnnouncementInput) {
    return httpClient<Announcement>(`/announcements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    })
  },

  publish(id: string) {
    return httpClient<Announcement>(`/announcements/${id}/publish`, { method: 'POST' })
  },

  cancel(id: string) {
    return httpClient<Announcement>(`/announcements/${id}/cancel`, { method: 'PATCH' })
  },

  getDeliveryStats(id: string) {
    return httpClient<{
      recipientCount: number
      readCount: number
      unreadCount: number
      acknowledgedCount: number
    }>(`/announcements/${id}/delivery-stats`)
  },
}
