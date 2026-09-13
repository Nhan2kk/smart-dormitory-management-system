import { httpClient } from '../../../common/services/axios'
import type { ChatAiAnswer, ChatAiBootstrap } from '../../../common/types'

const CHAT_AI_PATH = '/chat-ai'

export function fetchChatAiBootstrap(): Promise<ChatAiBootstrap> {
  return httpClient<ChatAiBootstrap>(`${CHAT_AI_PATH}/bootstrap`)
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

export function submitChatAiAnswerFeedback(interactionId: string, rating: 1 | 5): Promise<void> {
  return httpClient<void>(`${CHAT_AI_PATH}/interactions/${interactionId}/feedback`, {
    method: 'POST',
    body: JSON.stringify({ rating }),
  })
}
