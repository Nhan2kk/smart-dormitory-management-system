import type { ChatAiQuickQuestion } from './chat-ai-config.type'

export interface ChatAiBootstrap {
  enabled: boolean
  welcomeMessage: string
  fallbackMessage: string
  language: 'vi' | 'en'
  quickQuestions: ChatAiQuickQuestion[]
  /** `personal` (sinh viên) | `management` (quản lý) khi tài khoản tra cứu được dữ liệu qua chat. */
  dataScope?: ChatAiDataScope | null
  /** Câu hỏi gợi ý theo đúng các công cụ dữ liệu tài khoản được dùng. */
  dataQuickQuestions?: ChatAiQuickQuestion[]
}

export type ChatAiDataScope = 'personal' | 'management'

export type ChatAiDataFormat =
  'money' | 'number' | 'percent' | 'date' | 'datetime' | 'status' | 'text'

/** Số liệu backend dựng thẳng từ dữ liệu hệ thống (không qua AI), hiển thị dưới câu trả lời. */
export interface ChatAiDataBlock {
  type: 'stats' | 'table'
  titleKey: string
  scope: ChatAiDataScope
  stats: { key: string; value: string | number | null; format: ChatAiDataFormat }[]
  columns: { key: string; format: ChatAiDataFormat }[]
  rows: Record<string, string | number | null>[]
  totalRows: number
  generatedAt: string
}

export interface ChatAiCitation {
  sourceId: string
  documentId: string
  documentVersion: number
  filename: string
  excerpt: string
  score: number
  pageNumber: number | null
  section: string | null
}

export interface ChatAiAnswer {
  interactionId: string | null
  conversationId: string
  answer: string
  citations: ChatAiCitation[]
  grounded: boolean
  outOfScopeAnswer: boolean
  /** Câu trả lời dựa trên dữ liệu hệ thống của tài khoản đang hỏi. */
  dataAnswer?: boolean
  dataScope?: ChatAiDataScope | null
  dataBlocks?: ChatAiDataBlock[]
}

export interface ChatAiMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  interactionId?: string | null
  citations?: ChatAiCitation[]
  grounded?: boolean
  dataAnswer?: boolean
  dataScope?: ChatAiDataScope | null
  dataBlocks?: ChatAiDataBlock[]
  feedbackRating?: 1 | 5
}

export interface ChatAiConversation {
  id: string
  aiConversationId: string | null
  title: string
  createdAt: string
  updatedAt: string
  messages: ChatAiMessage[]
  /** Số lượt hỏi đáp server báo; dùng khi chưa tải tin nhắn của cuộc trò chuyện. */
  messageCount?: number
  /** Đã tải tin nhắn từ server (cuộc mới tạo trên máy coi như đã tải). */
  messagesLoaded?: boolean
}

/** `POST /chat-ai/conversations` — lịch sử dùng chung web và mobile. */
export interface ChatAiConversationSummary {
  id: string
  title: string
  createdAt: string | null
  updatedAt: string | null
  messageCount: number
}

/** `POST /chat-ai/conversations/messages` — một lượt hỏi đáp đã lưu. */
export interface ChatAiHistoryMessage {
  interactionId: string | null
  question: string
  answer: string
  citations: ChatAiCitation[]
  grounded: boolean
  feedbackRating: number | null
  createdAt: string | null
}
