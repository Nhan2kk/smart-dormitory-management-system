import { httpClient } from '../../../common/services/axios'
import type {
  RegistrationRepresentativeOptions,
  RegistrationRepresentativeRow,
  RegistrationRepresentativeQuery,
  RegistrationRepresentativeStats,
  RoomUtilityAccount,
} from '../../../common/types'
export const registrationApplicationsApi = {
  options: () =>
    httpClient<RegistrationRepresentativeOptions>(
      '/management/registrations/representatives/options',
      { method: 'POST', body: '{}' },
    ),
  search: (query: RegistrationRepresentativeQuery) =>
    httpClient<{ content: RegistrationRepresentativeRow[]; totalElements: number }>(
      '/management/registrations/representatives/search',
      { method: 'POST', body: JSON.stringify(query) },
    ),
  /** Số đơn theo trạng thái; bộ lọc trạng thái trong query bị bỏ qua. */
  stats: (query: Omit<RegistrationRepresentativeQuery, 'page' | 'size'>) =>
    httpClient<RegistrationRepresentativeStats>('/management/registrations/representatives/stats', {
      method: 'POST',
      body: JSON.stringify({ ...query, page: 0, size: 1 }),
    }),
  assign: (row: RegistrationRepresentativeRow, confirmReplacement = false) =>
    httpClient<RoomUtilityAccount>('/management/registrations/representatives/assign', {
      method: 'POST',
      body: JSON.stringify({
        roomId: row.roomId,
        studentId: row.studentId,
        confirmReplacement,
        expectedRepresentativeId: row.representativeId,
      }),
    }),
}
