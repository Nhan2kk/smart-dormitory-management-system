import { httpClient } from '../../../common/services/axios'
import type {
  RegistrationRepresentativeOptions,
  RegistrationRepresentativeRow,
  RegistrationRepresentativeQuery,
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
