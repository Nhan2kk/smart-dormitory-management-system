import type { ChatAiQuickQuestion } from './chat-ai-config.type'

export interface ChatAiBootstrap {
  enabled: boolean
  welcomeMessage: string
  fallbackMessage: string
  language: 'vi' | 'en'
  quickQuestions: ChatAiQuickQuestion[]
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
}

export interface ChatAiMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  interactionId?: string | null
  citations?: ChatAiCitation[]
  grounded?: boolean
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
