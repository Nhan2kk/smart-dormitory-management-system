import { useCallback, useEffect, useMemo, useState } from 'react'
import type {
  ChatAiBootstrap,
  ChatAiConversation,
  ChatAiConversationSummary,
  ChatAiHistoryMessage,
  ChatAiMessage,
} from '../../../common/types'
import {
  deleteChatAiConversation,
  fetchChatAiBootstrap,
  fetchChatAiConversationMessages,
  fetchChatAiConversations,
  sendQuestionToChatAi,
  submitChatAiAnswerFeedback,
} from '../api/chat-ai.api'

const createId = () => crypto.randomUUID()
/** Khoá lịch sử cũ lưu trên trình duyệt (trước khi lịch sử chuyển lên server). */
const LEGACY_STORAGE_PREFIX = 'smart-dorm.chat-ai.'

function fromSummary(summary: ChatAiConversationSummary): ChatAiConversation {
  const time = summary.updatedAt ?? summary.createdAt ?? new Date().toISOString()
  return {
    id: summary.id,
    aiConversationId: summary.id,
    title: summary.title,
    createdAt: summary.createdAt ?? time,
    updatedAt: time,
    messages: [],
    messageCount: summary.messageCount,
    messagesLoaded: false,
  }
}

/** Mỗi lượt hỏi đáp đã lưu thành hai tin nhắn (câu hỏi, câu trả lời). */
function toMessages(history: ChatAiHistoryMessage[]): ChatAiMessage[] {
  return history.flatMap((item, index) => {
    const key = item.interactionId ?? `h-${index}`
    const createdAt = item.createdAt ?? new Date().toISOString()
    const rating =
      item.feedbackRating === 1 || item.feedbackRating === 5 ? item.feedbackRating : undefined
    return [
      { id: `${key}-q`, role: 'user' as const, content: item.question, createdAt },
      {
        id: `${key}-a`,
        role: 'assistant' as const,
        content: item.answer,
        createdAt,
        interactionId: item.interactionId,
        citations: item.citations,
        grounded: item.grounded,
        feedbackRating: rating,
      },
    ]
  })
}

/**
 * Trò chuyện với Trợ lý AI. Lịch sử lấy từ server (`/chat-ai/conversations`) nên đồng bộ giữa web và mobile;
 * tin nhắn của từng cuộc chỉ tải khi mở cuộc đó.
 */
export function useChatAiConversations(userId: string) {
  const [bootstrap, setBootstrap] = useState<ChatAiBootstrap | null>(null)
  const [conversations, setConversations] = useState<ChatAiConversation[]>([])
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null)
  const [isLoadingBootstrap, setIsLoadingBootstrap] = useState(true)
  const [isSendingMessage, setIsSendingMessage] = useState(false)
  const [loadError, setLoadError] = useState<unknown>(null)

  useEffect(() => {
    let isCancelled = false
    // Lịch sử cũ trên trình duyệt không còn dùng (đã chuyển lên server).
    try {
      localStorage.removeItem(`${LEGACY_STORAGE_PREFIX}${userId}`)
    } catch {
      // Trình duyệt chặn localStorage: bỏ qua.
    }
    Promise.all([fetchChatAiBootstrap(), fetchChatAiConversations()])
      .then(([config, history]) => {
        if (isCancelled) return
        setBootstrap(config)
        const items = history.map(fromSummary)
        setConversations(items)
        setSelectedConversationId(items[0]?.id ?? null)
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
  }, [userId])

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId],
  )

  // Mở cuộc trò chuyện chưa tải tin nhắn → lấy từ server.
  const needsMessages = selectedConversation && !selectedConversation.messagesLoaded
  const loadingId = needsMessages ? selectedConversation.id : null
  useEffect(() => {
    if (!loadingId) return
    let isCancelled = false
    fetchChatAiConversationMessages(loadingId)
      .then((history) => {
        if (isCancelled) return
        setConversations((current) =>
          current.map((item) =>
            item.id === loadingId
              ? { ...item, messages: toMessages(history), messagesLoaded: true }
              : item,
          ),
        )
      })
      .catch((error: unknown) => {
        if (isCancelled) return
        setLoadError(error)
        // Đánh dấu đã thử để không kẹt trạng thái đang tải; mở lại trang để tải lại.
        setConversations((current) =>
          current.map((item) => (item.id === loadingId ? { ...item, messagesLoaded: true } : item)),
        )
      })
    return () => {
      isCancelled = true
    }
  }, [loadingId])
  const isLoadingMessages = loadingId !== null

  const startNewConversation = () => setSelectedConversationId(null)

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      const target = conversations.find((item) => item.id === conversationId)
      // Cuộc mới chưa có câu trả lời thì chưa có trên server: chỉ gỡ khỏi danh sách.
      if (target?.aiConversationId) await deleteChatAiConversation(target.aiConversationId)
      setConversations((current) => current.filter((item) => item.id !== conversationId))
      if (selectedConversationId === conversationId) setSelectedConversationId(null)
    },
    [conversations, selectedConversationId],
  )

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
      messagesLoaded: true,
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
        dataAnswer: response.dataAnswer,
        dataScope: response.dataScope,
        dataBlocks: response.dataBlocks,
      }
      // Cuộc mới: đổi mã tạm sang `conversationId` của server để web và mobile cùng một mã.
      const serverId = response.conversationId || localConversationId
      setConversations((current) =>
        current.map((item) =>
          item.id === localConversationId
            ? {
                ...item,
                id: serverId,
                aiConversationId: response.conversationId,
                updatedAt: assistantMessage.createdAt,
                messages: [...item.messages, assistantMessage],
                messageCount: (item.messageCount ?? 0) + 1,
              }
            : item,
        ),
      )
      setSelectedConversationId((current) => (current === localConversationId ? serverId : current))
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
    isLoadingMessages,
    isSendingMessage,
    loadError,
    selectConversation: setSelectedConversationId,
    startNewConversation,
    deleteConversation,
    sendQuestion,
    rateAnswer,
  }
}
