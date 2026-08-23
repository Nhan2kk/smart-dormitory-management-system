export const appConfig = {
  name: 'Smart Dormitory Management System',
  apiUrl: import.meta.env.VITE_API_URL ?? '/api/sdms/v1',
  useMockData: import.meta.env.VITE_USE_MOCK_DATA !== 'false',
} as const
