import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuthStore } from '../../../app/store/auth.store'
import { useAppStore } from '../../../app/store'
import type {
  ChatConversation,
  ChatMessage,
  ChatSend,
  ChatThreadState,
} from '../../../common/types'
import { supportChatApi } from '../api/support-chat.api'
import { connectSupportChat } from '../api/support-chat.socket'
import { mergeChatMessages } from '../utils/chat-state'

/** Gửi tín hiệu đang soạn tối đa mỗi 3 giây; phía nhận giữ dấu ba chấm 5 giây sau tín hiệu cuối. */
const TYPING_SEND_INTERVAL_MS = 3000
const TYPING_VISIBLE_MS = 5000

export function useSupportChat(student: boolean, conversationId?: string, enabled = true) {
  const { user, session, refresh: refreshAuth } = useAuthStore()
  const { notify } = useAppStore()
  const [state, setState] = useState<ChatThreadState>({
    conversation: null,
    messages: [],
    loading: true,
    hasMore: false,
  })
  const generation = useRef<object>({})
  const pending = useRef(new Map<string, { body: ChatSend; note: boolean }>())
  const currentId = useRef<string | undefined>(conversationId)
  const loadingOlder = useRef(false)
  /** Tên bên kia đang soạn tin (hiện dấu ba chấm); tự ẩn sau vài giây không có tín hiệu mới. */
  const [peerTyping, setPeerTyping] = useState<string | null>(null)
  const typingTimer = useRef<number | undefined>(undefined)
  const lastTypingSent = useRef(0)
  const clearPeerTyping = useCallback(() => {
    window.clearTimeout(typingTimer.current)
    setPeerTyping(null)
  }, [])
  const refresh = useCallback(async () => {
    if (!enabled || (!student && !conversationId)) return
    const version = generation.current
    const conversation = student
      ? await supportChatApi.conversation()
      : (await supportChatApi.detail(conversationId!)).conversation
    const page = await supportChatApi.messages(student, conversation.id)
    if (version !== generation.current) return
    currentId.current = conversation.id
    setState((previous) => ({
      conversation,
      messages: mergeChatMessages(previous.messages, page.items),
      hasMore: page.hasMore,
      loading: false,
    }))
    if (document.visibilityState === 'visible') await supportChatApi.read(student, conversation.id)
  }, [enabled, student, conversationId])
  useEffect(() => {
    const version = {}
    generation.current = version
    currentId.current = conversationId
    if (!enabled || (!student && !conversationId)) return
    void refresh().catch((error) => {
      notify(String(error.message), 'error')
      setState((s) => ({ ...s, loading: false }))
    })
    const visible = () => {
      if (document.visibilityState === 'visible')
        void refresh().catch((error) => notify(String(error.message), 'error'))
    }
    document.addEventListener('visibilitychange', visible)
    const disconnect = session?.accessToken
      ? connectSupportChat(
          session.accessToken,
          (event) => {
            if (event.conversationId !== currentId.current) return
            if (event.message?.senderRole === (student ? 'STAFF' : 'STUDENT')) clearPeerTyping()
            setState((s) => ({
              ...s,
              conversation: event.conversation,
              messages: event.message ? mergeChatMessages(s.messages, [event.message]) : s.messages,
            }))
            if (
              event.event === 'MESSAGE_CREATED' &&
              event.message?.senderRole === (student ? 'STAFF' : 'STUDENT') &&
              document.visibilityState === 'visible'
            )
              void supportChatApi
                .read(student, event.conversationId)
                .catch((error) => notify(String(error.message), 'error'))
          },
          () => {
            void refresh().catch((error) => notify(String(error.message), 'error'))
          },
          () => {
            void refreshAuth()
          },
          undefined,
          (event) => {
            if (event.conversationId !== currentId.current) return
            if (event.from !== (student ? 'STAFF' : 'STUDENT')) return
            setPeerTyping(event.name)
            window.clearTimeout(typingTimer.current)
            typingTimer.current = window.setTimeout(() => setPeerTyping(null), TYPING_VISIBLE_MS)
          },
        )
      : undefined
    return () => {
      generation.current = {}
      window.clearTimeout(typingTimer.current)
      disconnect?.()
      document.removeEventListener('visibilitychange', visible)
    }
  }, [conversationId, enabled, student, session?.accessToken, refresh, refreshAuth, notify, clearPeerTyping])
  /** Gọi khi người dùng gõ; gửi tín hiệu tối đa mỗi vài giây một lần, lỗi thì bỏ qua. */
  const notifyTyping = useCallback(() => {
    const now = Date.now()
    if (now - lastTypingSent.current < TYPING_SEND_INTERVAL_MS) return
    if (!student && !currentId.current) return
    lastTypingSent.current = now
    void supportChatApi.typing(student, currentId.current).catch(() => undefined)
  }, [student])
  const deliver = useCallback(
    async (body: ChatSend, note: boolean) => {
      try {
        const message = await supportChatApi.send(student, body, note)
        pending.current.delete(body.clientMessageId)
        setState((s) => ({ ...s, messages: mergeChatMessages(s.messages, [message]) }))
        void refresh().catch((error) => notify(error.message, 'error'))
      } catch (error) {
        setState((s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.clientMessageId === body.clientMessageId && m.delivery
              ? { ...m, delivery: 'failed' }
              : m,
          ),
        }))
        notify(error instanceof Error ? error.message : String(error), 'error')
      }
    },
    [student, notify, refresh],
  )
  const send = useCallback(
    async (
      content: string,
      attachmentIds: string[],
      note = false,
      confirmOtherAssignee = false,
    ) => {
      const clientMessageId = crypto.randomUUID()
      const body: ChatSend = {
        conversationId: currentId.current,
        clientMessageId,
        content,
        attachmentIds,
        confirmOtherAssignee,
      }
      pending.current.set(clientMessageId, { body, note })
      const message: ChatMessage = {
        id: clientMessageId,
        conversationId: currentId.current ?? '',
        clientMessageId,
        senderId: user?.id ?? '',
        senderName: user?.fullName ?? '',
        senderRole: student ? 'STUDENT' : 'STAFF',
        type: note ? 'NOTE' : 'TEXT',
        content,
        attachments: [],
        linkedRequestId: null,
        createdAt: new Date().toISOString(),
        delivery: 'sending',
      }
      setState((s) => ({ ...s, messages: mergeChatMessages(s.messages, [message]) }))
      await deliver(body, note)
    },
    [deliver, student, user?.id, user?.fullName],
  )
  const retry = (message: ChatMessage) => {
    const item = pending.current.get(message.clientMessageId)
    if (!item) return
    setState((s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.clientMessageId === message.clientMessageId ? { ...m, delivery: 'sending' } : m,
      ),
    }))
    void deliver(item.body, item.note)
  }
  const loadMore = async () => {
    const first = state.messages.find((m) => !m.delivery)
    if (!first || !state.hasMore || loadingOlder.current) return
    loadingOlder.current = true
    const version = generation.current
    try {
      const page = await supportChatApi.messages(
        student,
        currentId.current,
        first.createdAt,
        first.id,
      )
      if (version === generation.current)
        setState((s) => ({
          ...s,
          messages: mergeChatMessages(s.messages, page.items),
          hasMore: page.hasMore,
        }))
    } catch (error) {
      notify(error instanceof Error ? error.message : String(error), 'error')
    } finally {
      loadingOlder.current = false
    }
  }
  const setConversation = (conversation: ChatConversation) =>
    setState((s) => ({ ...s, conversation }))
  return { ...state, peerTyping, notifyTyping, send, retry, loadMore, refresh, setConversation }
}
