import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'
import type {
  IotIncident,
  IotIncidentFilterParams,
  ResolveIncidentPayload,
} from '../../../common/types/iot-incident.type'

export const iotIncidentApi = {
  async getIncidents(
    params: IotIncidentFilterParams = {},
  ): Promise<PaginatedResponse<IotIncident>> {
    const response = await httpClient<PaginatedResponse<IotIncident>>(
      '/management/iot-incidents/search',
      {
        method: 'POST',
        body: JSON.stringify({
          page: params.page ?? 0,
          size: params.size ?? 10,
          roomCode: params.roomCode?.trim().toUpperCase() || null,
          status: params.status === 'all' ? null : (params.status ?? null),
          severity: params.severity === 'all' ? null : (params.severity ?? null),
          sortBy: params.sortBy ?? null,
          sortDirection: params.sortDirection ?? null,
        }),
      },
    )

    return {
      content: response.content || [],
      totalElements: response.totalElements ?? 0,
      page: response.page ?? 0,
      size: response.size ?? 10,
      totalPages: response.totalPages ?? 1,
      first: response.first ?? true,
      last: response.last ?? true,
    }
  },

  async getIncidentById(id: string): Promise<IotIncident> {
    return httpClient<IotIncident>('/management/iot-incidents/details', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
  },

  async acknowledgeIncident(id: string): Promise<IotIncident> {
    return httpClient<IotIncident>(`/management/iot-incidents/${id}/acknowledge`, {
      method: 'POST',
    })
  },

  async resolveIncident(id: string, payload: ResolveIncidentPayload): Promise<IotIncident> {
    return httpClient<IotIncident>(`/management/iot-incidents/${id}/resolve`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
