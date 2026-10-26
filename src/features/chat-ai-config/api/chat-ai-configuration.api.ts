import { httpClient } from '../../../common/services/axios'
import type { ChatAiConfiguration } from '../../../common/types'

const CHAT_AI_CONFIGURATION_PATH = '/management/chat-ai-configuration'

export function fetchCurrentChatAiConfiguration(): Promise<ChatAiConfiguration> {
  return httpClient<ChatAiConfiguration>(CHAT_AI_CONFIGURATION_PATH, { method: 'POST' })
}

export function saveChatAiConfiguration(
  configuration: ChatAiConfiguration,
): Promise<ChatAiConfiguration> {
  const requestBody = {
    enabled: configuration.enabled,
    regulationsOnly: configuration.regulationsOnly,
    allowOutOfScope: configuration.allowOutOfScope,
    dataSources: configuration.dataSources.map(({ id, enabled }) => ({ id, enabled })),
    welcomeMessage: configuration.welcomeMessage,
    fallbackMessage: configuration.fallbackMessage,
    tone: configuration.tone,
    language: configuration.language,
    quickQuestions: configuration.quickQuestions.map(({ id, textKey }) => ({ id, textKey })),
  }

  return httpClient<ChatAiConfiguration>(CHAT_AI_CONFIGURATION_PATH, {
    method: 'PUT',
    body: JSON.stringify(requestBody),
  })
}

export function restoreDefaultChatAiConfiguration(): Promise<ChatAiConfiguration> {
  return httpClient<ChatAiConfiguration>(`${CHAT_AI_CONFIGURATION_PATH}/restore-defaults`, {
    method: 'POST',
  })
}
