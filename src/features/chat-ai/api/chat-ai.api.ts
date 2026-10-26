import { httpClient } from '../../../common/services/axios'
import type {
  ChatAiAnswer,
  ChatAiBootstrap,
  ChatAiConversationSummary,
  ChatAiHistoryMessage,
} from '../../../common/types'

const CHAT_AI_PATH = '/chat-ai'

export function fetchChatAiBootstrap(): Promise<ChatAiBootstrap> {
  return httpClient<ChatAiBootstrap>(`${CHAT_AI_PATH}/bootstrap`, { method: 'POST' })
}

export function sendQuestionToChatAi(
  question: string,
  conversationId?: string | null,
): Promise<ChatAiAnswer> {
  return httpClient<ChatAiAnswer>(`${CHAT_AI_PATH}/messages`, {
    method: 'POST',
    body: JSON.stringify({ question, conversationId: conversationId || undefined }),
  })
}

/** Lịch sử trò chuyện của người đang đăng nhập (lưu trên server, dùng chung web và mobile). */
export function fetchChatAiConversations(): Promise<ChatAiConversationSummary[]> {
  return httpClient<ChatAiConversationSummary[]>(`${CHAT_AI_PATH}/conversations`, {
    method: 'POST',
  })
}

export function fetchChatAiConversationMessages(
  conversationId: string,
): Promise<ChatAiHistoryMessage[]> {
  return httpClient<ChatAiHistoryMessage[]>(`${CHAT_AI_PATH}/conversations/messages`, {
    method: 'POST',
    body: JSON.stringify({ conversationId }),
  })
}

export function deleteChatAiConversation(conversationId: string): Promise<void> {
  return httpClient<void>(`${CHAT_AI_PATH}/conversations/delete`, {
    method: 'POST',
    body: JSON.stringify({ conversationId }),
  })
}

export function submitChatAiAnswerFeedback(interactionId: string, rating: 1 | 5): Promise<void> {
  return httpClient<void>(`${CHAT_AI_PATH}/interactions/${interactionId}/feedback`, {
    method: 'POST',
    body: JSON.stringify({ rating }),
  })
}
