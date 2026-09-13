import { useEffect, useMemo, useState } from 'react'
import type { ChatAiBootstrap, ChatAiConversation, ChatAiMessage } from '../../../common/types'
import {
  fetchChatAiBootstrap,
  sendQuestionToChatAi,
  submitChatAiAnswerFeedback,
} from '../api/chat-ai.api'

const createId = () => crypto.randomUUID()

function loadStoredConversations(storageKey: string): ChatAiConversation[] {
  try {
    const storedValue = localStorage.getItem(storageKey)
    return storedValue ? (JSON.parse(storedValue) as ChatAiConversation[]) : []
  } catch {
    return []
  }
}

export function useChatAiConversations(userId: string) {
  const storageKey = `smart-dorm.chat-ai.${userId}`
  const [bootstrap, setBootstrap] = useState<ChatAiBootstrap | null>(null)
  const [conversations, setConversations] = useState<ChatAiConversation[]>(() =>
    loadStoredConversations(storageKey),
  )
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(
    () => loadStoredConversations(storageKey)[0]?.id ?? null,
  )
  const [isLoadingBootstrap, setIsLoadingBootstrap] = useState(true)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const [loadError, setLoadError] = useState<unknown>(null)

  useEffect(() => {
    let isCancelled = false
    fetchChatAiBootstrap()
      .then((value) => {
        if (!isCancelled) setBootstrap(value)
      })
      .catch((error: unknown) => {
        if (!isCancelled) setLoadError(error)
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingBootstrap(false)
      })
    return () => {
      isCancelled = true
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(conversations))
  }, [conversations, storageKey])

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId],
  )

  const startNewConversation = () => setSelectedConversationId(null)

  const deleteConversation = (conversationId: string) => {
    setConversations((current) => current.filter((item) => item.id !== conversationId))
    if (selectedConversationId === conversationId) setSelectedConversationId(null)
  }

  const sendQuestion = async (question: string) => {
    const normalizedQuestion = question.trim()
    if (!normalizedQuestion || isSendingMessage) return

    const now = new Date().toISOString()
    const localConversationId = selectedConversation?.id ?? createId()
    const userMessage: ChatAiMessage = {
      id: createId(),
      role: 'user',
      content: normalizedQuestion,
      createdAt: now,
    }
    const conversation: ChatAiConversation = selectedConversation ?? {
      id: localConversationId,
      aiConversationId: null,
      title: normalizedQuestion.slice(0, 60),
      createdAt: now,
      updatedAt: now,
      messages: [],
    }

    setSelectedConversationId(localConversationId)
    setConversations((current) => [
      {
        ...conversation,
        updatedAt: now,
        messages: [...conversation.messages, userMessage],
      },
      ...current.filter((item) => item.id !== localConversationId),
    ])
    setIsSendingMessage(true)

    try {
      const response = await sendQuestionToChatAi(normalizedQuestion, conversation.aiConversationId)
      const assistantMessage: ChatAiMessage = {
        id: createId(),
        role: 'assistant',
        content: response.answer,
        createdAt: new Date().toISOString(),
        interactionId: response.interactionId,
        citations: response.citations,
        grounded: response.grounded,
      }
      setConversations((current) =>
        current.map((item) =>
          item.id === localConversationId
            ? {
                ...item,
                aiConversationId: response.conversationId,
                updatedAt: assistantMessage.createdAt,
                messages: [...item.messages, assistantMessage],
              }
            : item,
        ),
      )
    } finally {
      setIsSendingMessage(false)
    }
  }

  const rateAnswer = async (messageId: string, interactionId: string, rating: 1 | 5) => {
    await submitChatAiAnswerFeedback(interactionId, rating)
    setConversations((current) =>
      current.map((conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) =>
          message.id === messageId ? { ...message, feedbackRating: rating } : message,
        ),
      })),
    )
  }

  return {
    bootstrap,
    conversations,
    selectedConversation,
    selectedConversationId,
    isLoadingBootstrap,
    isSendingMessage,
    loadError,
    selectConversation: setSelectedConversationId,
    startNewConversation,
    deleteConversation,
    sendQuestion,
    rateAnswer,
  }
}
