import { httpClient } from '../../../common/services/axios'
import type {
  RoomTelemetryDetail,
  UtilityManagementAnalyticsData,
  UtilityManagementRoom,
  UtilityManagementSummaryData,
} from '../../../common/types/utility-management.type'
import {
  MOCK_UTILITY_MANAGEMENT_ROOMS,
  MOCK_UTILITY_MANAGEMENT_TRENDS,
} from '../../../mocks/utility-management.mock'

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

export const utilityApi = {
  async getSummary(payload: UtilityFilterPayload = {}): Promise<UtilityManagementSummaryData> {
    try {
      return await httpClient<UtilityManagementSummaryData>('/management/utilities/summary', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    } catch {
      return {
        totalElectricityKwh: 1420.5,
        totalWaterM3: 86.4,
        totalCost: 5557500,
        occupiedRooms: 42,
        totalRooms: 48,
        anomalyRoomsCount: 1,
        activeDevicesCount: 42,
      }
    }
  },

  async getAnalytics(payload: UtilityFilterPayload = {}): Promise<UtilityManagementAnalyticsData> {
    try {
      return await httpClient<UtilityManagementAnalyticsData>('/management/utilities/analytics', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
    } catch {
      return {
        trends: MOCK_UTILITY_MANAGEMENT_TRENDS,
        byBuilding: [
          { building: 'A', electricityKwh: 480.2, waterM3: 28.5, percentage: 33.8 },
          { building: 'B', electricityKwh: 390.1, waterM3: 24.1, percentage: 27.5 },
          { building: 'C', electricityKwh: 310.2, waterM3: 19.8, percentage: 21.8 },
          { building: 'D', electricityKwh: 240.0, waterM3: 14.0, percentage: 16.9 },
        ],
        topRooms: [
          { roomCode: 'ROOM_01', buildingCode: 'A', electricityKwh: 185.4, waterM3: 8.2 },
          { roomCode: 'A205', buildingCode: 'A', electricityKwh: 162.0, waterM3: 7.5 },
          { roomCode: 'B102', buildingCode: 'B', electricityKwh: 148.5, waterM3: 6.9 },
          { roomCode: 'C304', buildingCode: 'C', electricityKwh: 135.2, waterM3: 5.8 },
          { roomCode: 'D201', buildingCode: 'D', electricityKwh: 120.0, waterM3: 5.1 },
        ],
      }
    }
  },

  async getRooms(payload: UtilityFilterPayload = {}): Promise<UtilityManagementRoom[]> {
    try {
      const response = await httpClient<any[]>('/management/utilities/rooms', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      if (Array.isArray(response) && response.length > 0) {
        return response.map((item) => ({
          id: item.id || `util-${item.roomCode || item.room}`,
          room: item.roomCode || item.room || 'P.---',
          building: item.buildingCode || item.building || 'A',
          occupants: item.occupantsCount ?? item.occupants ?? 4,
          electricityKwh: item.electricityKwh ?? 0,
          waterM3: item.waterM3 ?? 0,
          electricityCost: item.electricityCost ?? 0,
          waterCost: item.waterCost ?? 0,
          status: item.status || (item.hasAnomaly ? 'anomaly' : 'normal'),
          startElectricityKwh: item.startElectricityKwh,
          endElectricityKwh: item.endElectricityKwh,
          startWaterM3: item.startWaterM3,
          endWaterM3: item.endWaterM3,
          floor: item.floor ?? 1,
          hasAnomaly: Boolean(item.hasAnomaly),
          anomalyDescription: item.anomalyDescription,
          lastReportedAt: item.lastReportedAt,
        }))
      }
    } catch {
      // Fallback
    }

    return MOCK_UTILITY_MANAGEMENT_ROOMS.map((room) => ({
      ...room,
      hasAnomaly: room.status === 'anomaly',
      anomalyDescription:
        room.status === 'anomaly'
          ? 'NGUY CƠ RÒ RỈ NƯỚC: Nước chảy liên tục vào khung giờ đêm 2h-4h sáng'
          : null,
    }))
  },

  async getRoomDetail(roomCode: string): Promise<RoomTelemetryDetail> {
    try {
      return await httpClient<RoomTelemetryDetail>('/management/utilities/rooms/details', {
        method: 'POST',
        body: JSON.stringify({ roomCode }),
      })
    } catch {
      return {
        roomCode: roomCode.toUpperCase(),
        buildingCode: roomCode.charAt(0) || 'A',
        floor: Number(roomCode.match(/\d/)?.[0] || '1'),
        occupantsCount: 4,
        lastReportedAt: new Date().toISOString(),
        currentVoltageV: 223.5,
        currentCurrentA: 3.8,
        currentPowerW: 845.0,
        currentEnergyKwh: 305.9,
        currentFlowRateLpm: 0.0,
        currentTotalLiters: 20500.0,
        hasAnomaly: roomCode.includes('205'),
        anomalyDescriptions: roomCode.includes('205')
          ? ['NGUY CƠ RÒ RỈ NƯỚC: Lưu lượng nước ghi nhận 0.8 L/phút liên tục từ 02:00 - 04:00']
          : [],
        electricityHourly: [
          {
            recordedAt: '2026-09-23T15:00:00Z',
            metrics: { consumptionKwh: 0.85, avgPowerW: 850, avgVoltageV: 223, maxCurrentA: 3.8 },
            aiLabel: { status: 'NORMAL', note: 'Mức tiêu thụ bình thường' },
          },
          {
            recordedAt: '2026-09-23T14:00:00Z',
            metrics: { consumptionKwh: 0.72, avgPowerW: 720, avgVoltageV: 222, maxCurrentA: 3.2 },
            aiLabel: { status: 'NORMAL', note: 'Mức tiêu thụ bình thường' },
          },
        ],
        waterHourly: [
          {
            recordedAt: '2026-09-23T15:00:00Z',
            metrics: { consumptionM3: 0.045, consumptionLiters: 45, avgFlowRateLpm: 3.0, activeMinutes: 15 },
            aiLabel: { status: 'NORMAL', note: 'Lưu lượng trong ngưỡng bình thường' },
          },
        ],
      }
    }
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
