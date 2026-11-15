import { Client, ReconnectionTimeMode, type IMessage } from '@stomp/stompjs'
import { appConfig } from '../../config'
import { getAuthAccessToken } from '../../app/auth/auth.session'

export type StompSubscription = {
  destination: string
  onMessage: (body: unknown) => void
}

export type StompConnectionHandlers = {
  onConnected?: (connected: boolean) => void
  /** Kết nối lại sau khi rớt mạng: nơi gọi nên tải lại dữ liệu có thể đã lỡ. */
  onReconnect?: () => void
  onAuthError?: () => void
}

/**
 * Một kết nối STOMP tới `{apiUrl}/ws` (hoặc `VITE_WEBSOCKET_URL`) với các kênh cần theo dõi.
 * Tự kết nối lại (lùi dần tới 30 giây) và luôn dùng access token mới nhất khi kết nối lại.
 */
export class StompConnection {
  private readonly client: Client
  private connectedOnce = false

  private constructor(
    token: string,
    subscriptions: StompSubscription[],
    handlers: StompConnectionHandlers,
  ) {
    this.client = new Client({
      brokerURL: StompConnection.url(),
      connectHeaders: { Authorization: `Bearer ${token}` },
      beforeConnect: () => {
        this.client.connectHeaders = { Authorization: `Bearer ${getAuthAccessToken() ?? token}` }
      },
      connectionTimeout: 10_000,
      reconnectDelay: 2_000,
      reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
      maxReconnectDelay: 30_000,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
      onConnect: () => {
        handlers.onConnected?.(true)
        if (this.connectedOnce) handlers.onReconnect?.()
        this.connectedOnce = true
        for (const subscription of subscriptions) {
          this.client.subscribe(subscription.destination, (message: IMessage) => {
            try {
              subscription.onMessage(JSON.parse(message.body))
            } catch {
              // Bỏ qua khung lỗi, giữ kênh tiếp tục chạy.
            }
          })
        }
      },
      onDisconnect: () => handlers.onConnected?.(false),
      onWebSocketClose: () => handlers.onConnected?.(false),
      onStompError: () => {
        handlers.onConnected?.(false)
        handlers.onAuthError?.()
      },
    })
  }

  /**
   * Mở kết nối; trả về hàm đóng (dùng làm cleanup của `useEffect`).
   *
   * Kích hoạt lùi một nhịp: effect chạy rồi dọn ngay (StrictMode, phụ thuộc đổi liên tiếp khi trang vừa
   * tải) thì chưa tạo socket nào, tránh lỗi "WebSocket is closed before the connection is established".
   */
  static open(
    token: string,
    subscriptions: StompSubscription[],
    handlers: StompConnectionHandlers = {},
  ) {
    const connection = new StompConnection(token, subscriptions, handlers)
    const timer = window.setTimeout(() => connection.client.activate(), 0)
    return () => {
      window.clearTimeout(timer)
      if (connection.client.active) void connection.client.deactivate()
    }
  }

  private static url() {
    if (appConfig.webSocketUrl) return appConfig.webSocketUrl
    const apiUrl = new URL(appConfig.apiUrl, window.location.origin)
    apiUrl.protocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:'
    apiUrl.pathname = `${apiUrl.pathname.replace(/\/$/, '')}/ws`
    apiUrl.search = ''
    apiUrl.hash = ''
    return apiUrl.toString()
  }
}
