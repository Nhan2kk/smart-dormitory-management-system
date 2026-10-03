import { httpClient } from '../../../common/services/axios'
import type {
  RoomTelemetryDetail,
  UtilityManagementAnalyticsData,
  UtilityManagementRoom,
  UtilityManagementSummaryData,
} from '../../../common/types/utility-management.type'
export interface UtilityFilterPayload {
  building?: string
  month?: number
  year?: number
  status?: string
  keyword?: string
}

export interface GenerateBillsPayload {
  month: number | string
  building?: string
}

type RawUtilityRoom = Partial<UtilityManagementRoom> & {
  roomCode?: string
  buildingCode?: string
  occupantsCount?: number
}

export const utilityApi = {
  async getSummary(payload: UtilityFilterPayload = {}): Promise<UtilityManagementSummaryData> {
    return httpClient<UtilityManagementSummaryData>('/management/utilities/summary', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async getAnalytics(payload: UtilityFilterPayload = {}): Promise<UtilityManagementAnalyticsData> {
    return httpClient<UtilityManagementAnalyticsData>('/management/utilities/analytics', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async getRooms(payload: UtilityFilterPayload = {}): Promise<UtilityManagementRoom[]> {
    const response = await httpClient<RawUtilityRoom[]>('/management/utilities/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    if (!Array.isArray(response)) {
      return []
    }

    return response
      .filter((item) => item && (item.roomCode || item.room))
      .map((item) => ({
        id: item.id || `util-${item.roomCode || item.room}`,
        room: String(item.roomCode || item.room),
        building:
          item.buildingCode || item.building || String(item.roomCode || item.room).charAt(0),
        occupants: item.occupantsCount ?? item.occupants ?? 0,
        electricityKwh: item.electricityKwh ?? 0,
        waterM3: item.waterM3 ?? 0,
        electricityCost: item.electricityCost ?? null,
        waterCost: item.waterCost ?? null,
        priceStatus: item.priceStatus,
        status: item.status || (item.hasAnomaly ? 'anomaly' : 'normal'),
        startElectricityKwh: item.startElectricityKwh,
        endElectricityKwh: item.endElectricityKwh,
        startWaterM3: item.startWaterM3,
        endWaterM3: item.endWaterM3,
        floor: item.floor,
        hasAnomaly: Boolean(item.hasAnomaly),
        anomalyDescription: item.anomalyDescription,
        lastReportedAt: item.lastReportedAt,
      }))
  },

  async getRoomDetail(roomCode: string): Promise<RoomTelemetryDetail> {
    return httpClient<RoomTelemetryDetail>('/management/utilities/rooms/details', {
      method: 'POST',
      body: JSON.stringify({ roomCode }),
    })
  },

  async generateBills(payload: GenerateBillsPayload): Promise<{
    status: string
    message: string
    generatedCount?: number
    totalAmount?: number
  }> {
    return httpClient<{
      status: string
      message: string
      generatedCount?: number
      totalAmount?: number
    }>('/management/utilities/bills/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
