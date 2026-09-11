export const appConfig = {
  name: 'Smart Dormitory Management System',
  apiUrl: import.meta.env.VITE_API_URL ?? '/api/sdms/v1',
  webSocketUrl: import.meta.env.VITE_WEBSOCKET_URL as string | undefined,
  useMockData: import.meta.env.VITE_USE_MOCK_DATA !== 'false',
} as const
