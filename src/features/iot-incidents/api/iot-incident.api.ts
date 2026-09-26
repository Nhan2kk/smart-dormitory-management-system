import { httpClient } from '../../../common/services/axios'
import type { PaginatedResponse } from '../../../common/types'
import type {
  IotIncident,
  IotIncidentFilterParams,
  ResolveIncidentPayload,
} from '../../../common/types/iot-incident.type'

export const iotIncidentApi = {
  async getIncidents(params: IotIncidentFilterParams = {}): Promise<PaginatedResponse<IotIncident>> {
    const query = new URLSearchParams()
    if (params.page !== undefined) query.set('page', String(params.page))
    if (params.size !== undefined) query.set('size', String(params.size))
    if (params.roomCode && params.roomCode.trim() !== '') {
      query.set('roomCode', params.roomCode.trim().toUpperCase())
    }
    if (params.status && params.status !== 'all') {
      query.set('status', params.status)
    }
    if (params.severity && params.severity !== 'all') {
      query.set('severity', params.severity)
    }

    const queryString = query.toString()
    const url = `/management/iot-incidents${queryString ? `?${queryString}` : ''}`

    const response = await httpClient<PaginatedResponse<IotIncident>>(url, {
      method: 'GET',
    })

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
    return httpClient<IotIncident>(`/management/iot-incidents/${id}`, {
      method: 'GET',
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
