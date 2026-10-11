export const appConfig = {
  name: 'Smart Dormitory Management System',
  apiUrl: import.meta.env.VITE_API_URL ?? '/api/sdms/v1',
  webSocketUrl: import.meta.env.VITE_WEBSOCKET_URL as string | undefined,
  // Chỉ bật mock khi khai báo rõ VITE_USE_MOCK_DATA=true; thiếu biến (ví dụ bản build trên server) thì gọi API thật.
  useMockData: import.meta.env.VITE_USE_MOCK_DATA === 'true',
} as const
