import { httpClient } from '../../../common/services/axios'
import type {
  ChatConversation,
  ChatMessage,
  ChatMessagePage,
  ChatSend,
  ChatInboxFilter,
  ChatPage,
  ChatStudentContext,
  ChatSettings,
  ChatInfo,
  ChatQuickReply,
  ChatEmployee,
  ChatStats,
} from '../../../common/types'

function post<T>(path: string, body: unknown = {}) {
  return httpClient<T>(path, { method: 'POST', body: JSON.stringify(body) })
}
export const supportChatApi = {
  conversation: () => post<ChatConversation>('/student/chat/conversation'),
  info: () => post<ChatInfo>('/student/chat/info'),
  messages: (student: boolean, conversationId?: string, before?: string, beforeId?: string) =>
    post<ChatMessagePage>(`${student ? '/student' : '/management'}/chat/messages/search`, {
      conversationId,
      before,
      beforeId,
      size: 30,
    }),
  send: (student: boolean, body: ChatSend, note = false) =>
    post<ChatMessage>(
      `${student ? '/student' : '/management'}/chat/${note ? 'notes' : 'messages'}/send`,
      body,
    ),
  read: (student: boolean, id?: string) =>
    post<{ unreadCount: number }>(
      `${student ? '/student/chat/read' : '/management/chat/conversations/read'}`,
      { id },
    ),
  /** Báo đang soạn tin để bên kia thấy dấu ba chấm. */
  typing: (student: boolean, id?: string) =>
    post<void>(student ? '/student/chat/typing' : '/management/chat/conversations/typing', { id }),
  unread: (student: boolean) =>
    post<{ unreadCount: number }>(`${student ? '/student' : '/management'}/chat/unread-count`),
  rate: (rating: number, comment?: string) =>
    post<ChatConversation>('/student/chat/rate', { rating, comment }),
  search: (filter: ChatInboxFilter) =>
    post<ChatPage>('/management/chat/conversations/search', filter),
  detail: (id: string) =>
    post<{ conversation: ChatConversation; student: ChatStudentContext }>(
      '/management/chat/conversations/detail',
      { id },
    ),
  action: (
    action: 'assign' | 'transfer' | 'close' | 'reopen',
    id: string,
    employeeId?: string,
    note?: string,
  ) => post<ChatConversation>(`/management/chat/conversations/${action}`, { id, employeeId, note }),
  employees: () => post<ChatEmployee[]>('/management/chat/employees/search'),
  buildings: () => post<{ id: string; name: string }[]>('/management/chat/buildings/search'),
  settings: () => post<ChatSettings>('/management/chat/settings/detail'),
  saveSettings: (settings: ChatSettings) =>
    post<ChatSettings>('/management/chat/settings/save', settings),
  quickReplies: (includeInactive = false) =>
    post<ChatQuickReply[]>('/management/chat/quick-replies/search', { includeInactive }),
  saveReply: (reply: ChatQuickReply) =>
    post<ChatQuickReply>('/management/chat/quick-replies/save', reply),
  deleteReply: (id: string) => post<void>('/management/chat/quick-replies/delete', { id }),
  maintenance: (id: string, title: string, description: string, attachmentMessageIds: string[]) =>
    post<{ requestId: string }>('/management/chat/conversations/create-maintenance-request', {
      id,
      title,
      description,
      attachmentMessageIds,
    }),
  stats: (from: string, to: string) => post<ChatStats>('/management/chat/stats', { from, to }),
}
