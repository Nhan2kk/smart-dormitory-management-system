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
}
