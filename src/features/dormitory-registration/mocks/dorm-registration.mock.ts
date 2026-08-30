import type { DormBuilding, DormFloor, DormRoom } from '../../../common/types'

// ─── Buildings ─────────────────────────────────────────────────────────────

export const MOCK_DORM_BUILDINGS: DormBuilding[] = [
  { id: 'A', name: 'Tòa A', area: 'Khu trung tâm', floors: 6, status: 'active' },
  { id: 'B', name: 'Tòa B', area: 'Khu phía Đông', floors: 5, status: 'active' },
  { id: 'C', name: 'Tòa C', area: 'Khu phía Tây', floors: 6, status: 'active' },
  { id: 'D', name: 'Tòa D', area: 'Khu phía Nam', floors: 6, status: 'active' },
  { id: 'E', name: 'Tòa E', area: 'Khu cao cấp', floors: 5, status: 'active' },
]

// ─── Floors ────────────────────────────────────────────────────────────────

export const MOCK_DORM_FLOORS: DormFloor[] = [
  // Tòa A
  { id: 'A1', buildingId: 'A', name: 'Tầng 1', floorNumber: 1, totalRooms: 13, availableRooms: 8 },
  { id: 'A2', buildingId: 'A', name: 'Tầng 2', floorNumber: 2, totalRooms: 13, availableRooms: 7 },
  { id: 'A3', buildingId: 'A', name: 'Tầng 3', floorNumber: 3, totalRooms: 13, availableRooms: 5 },
  { id: 'A4', buildingId: 'A', name: 'Tầng 4', floorNumber: 4, totalRooms: 13, availableRooms: 10 },
  { id: 'A5', buildingId: 'A', name: 'Tầng 5', floorNumber: 5, totalRooms: 13, availableRooms: 3 },
  { id: 'A6', buildingId: 'A', name: 'Tầng 6', floorNumber: 6, totalRooms: 13, availableRooms: 6 },
  // Tòa B
  { id: 'B1', buildingId: 'B', name: 'Tầng 1', floorNumber: 1, totalRooms: 10, availableRooms: 4 },
  { id: 'B2', buildingId: 'B', name: 'Tầng 2', floorNumber: 2, totalRooms: 10, availableRooms: 6 },
  { id: 'B3', buildingId: 'B', name: 'Tầng 3', floorNumber: 3, totalRooms: 10, availableRooms: 2 },
  { id: 'B4', buildingId: 'B', name: 'Tầng 4', floorNumber: 4, totalRooms: 10, availableRooms: 7 },
  { id: 'B5', buildingId: 'B', name: 'Tầng 5', floorNumber: 5, totalRooms: 10, availableRooms: 5 },
  // Tòa C
  { id: 'C1', buildingId: 'C', name: 'Tầng 1', floorNumber: 1, totalRooms: 12, availableRooms: 9 },
  { id: 'C2', buildingId: 'C', name: 'Tầng 2', floorNumber: 2, totalRooms: 12, availableRooms: 4 },
  { id: 'C3', buildingId: 'C', name: 'Tầng 3', floorNumber: 3, totalRooms: 12, availableRooms: 7 },
  { id: 'C4', buildingId: 'C', name: 'Tầng 4', floorNumber: 4, totalRooms: 12, availableRooms: 3 },
  { id: 'C5', buildingId: 'C', name: 'Tầng 5', floorNumber: 5, totalRooms: 12, availableRooms: 8 },
  { id: 'C6', buildingId: 'C', name: 'Tầng 6', floorNumber: 6, totalRooms: 12, availableRooms: 6 },
]

// ─── Helper to generate beds ───────────────────────────────────────────────

type BedGen = {
  count: number
  bunk: boolean
  occupiedIndexes: number[]
  maintenanceIndexes?: number[]
}

function generateBeds(roomId: string, config: BedGen) {
  const { count, bunk, occupiedIndexes, maintenanceIndexes = [] } = config
  return Array.from({ length: count }, (_, i) => {
    const code = String(i + 1).padStart(2, '0')
    const isOccupied = occupiedIndexes.includes(i)
    const isMaintenance = maintenanceIndexes.includes(i)
    return {
      id: `${roomId}-bed-${code}`,
      code,
      label: `Giường ${code}`,
      status: isMaintenance
        ? ('maintenance' as const)
        : isOccupied
          ? ('occupied' as const)
          : ('available' as const),
      ...(bunk ? { bunkLevel: (i % 2 === 0 ? 1 : 2) as 1 | 2 } : {}),
      ...(isOccupied ? { studentName: `SV ${roomId}-${code}` } : {}),
    }
  })
}

// ─── Rooms — Tầng 2 Tòa A (full detail for the UI demo) ───────────────────

function roomStatus(beds: ReturnType<typeof generateBeds>): 'available' | 'full' | 'maintenance' {
  const allMaint = beds.every((b) => b.status === 'maintenance')
  if (allMaint) return 'maintenance'
  const hasAvailable = beds.some((b) => b.status === 'available')
  return hasAvailable ? 'available' : 'full'
}

const A2_ROOMS_RAW: {
  code: string
  cap: number
  bunk: boolean
  occupied: number[]
  maint?: number[]
}[] = [
  { code: 'A2.01', cap: 10, bunk: true, occupied: [0, 1, 2, 3, 4, 5, 6, 7] },
  { code: 'A2.02', cap: 10, bunk: true, occupied: [5], maint: [1] },
  { code: 'A2.03', cap: 10, bunk: true, occupied: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { code: 'A2.04', cap: 10, bunk: true, occupied: [0, 1, 2, 3] },
  { code: 'A2.05', cap: 10, bunk: true, occupied: [0, 1, 2, 3, 4, 5] },
  { code: 'A2.06', cap: 10, bunk: true, occupied: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { code: 'A2.07', cap: 10, bunk: true, occupied: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { code: 'A2.08', cap: 10, bunk: true, occupied: [0, 1, 2] },
  { code: 'A2.09', cap: 10, bunk: true, occupied: [], maint: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { code: 'A2.10', cap: 10, bunk: true, occupied: [0, 1, 2, 3, 4, 5, 6] },
  { code: 'A2.11', cap: 10, bunk: true, occupied: [0, 1] },
  { code: 'A2.12', cap: 10, bunk: true, occupied: [0, 1, 2, 3] },
  { code: 'A2.13', cap: 10, bunk: true, occupied: [0, 1, 2, 3, 4, 5, 6, 7] },
]

const A2_ROOMS: DormRoom[] = A2_ROOMS_RAW.map((r, idx) => {
  const roomId = `A2-${idx + 1}`
  const beds = generateBeds(roomId, {
    count: r.cap,
    bunk: r.bunk,
    occupiedIndexes: r.occupied,
    maintenanceIndexes: r.maint,
  })
  return {
    id: roomId,
    code: r.code,
    buildingId: 'A',
    floorId: 'A2',
    capacity: r.cap,
    occupants: r.occupied.length,
    hasBunkBeds: r.bunk,
    pricePerMonth: 750000,
    status: roomStatus(beds),
    beds,
  }
})

// ─── Rooms — Tầng 1 Tòa A (single beds) ───────────────────────────────────

const A1_ROOMS_RAW: {
  code: string
  cap: number
  bunk: boolean
  occupied: number[]
  maint?: number[]
}[] = [
  { code: 'A1.01', cap: 4, bunk: false, occupied: [0, 1, 2, 3] },
  { code: 'A1.02', cap: 4, bunk: false, occupied: [0, 1] },
  { code: 'A1.03', cap: 4, bunk: false, occupied: [0, 1, 2, 3] },
  { code: 'A1.04', cap: 6, bunk: false, occupied: [0, 1, 2] },
  { code: 'A1.05', cap: 4, bunk: false, occupied: [] },
  { code: 'A1.06', cap: 4, bunk: false, occupied: [0, 1, 2, 3] },
  { code: 'A1.07', cap: 6, bunk: false, occupied: [0, 1] },
  { code: 'A1.08', cap: 4, bunk: false, occupied: [0] },
  { code: 'A1.09', cap: 4, bunk: false, occupied: [], maint: [0, 1, 2, 3] },
  { code: 'A1.10', cap: 6, bunk: false, occupied: [0, 1, 2, 3, 4, 5] },
  { code: 'A1.11', cap: 4, bunk: false, occupied: [0, 1, 2] },
  { code: 'A1.12', cap: 4, bunk: false, occupied: [0] },
  { code: 'A1.13', cap: 6, bunk: false, occupied: [0, 1, 2, 3] },
]

const A1_ROOMS: DormRoom[] = A1_ROOMS_RAW.map((r, idx) => {
  const roomId = `A1-${idx + 1}`
  const beds = generateBeds(roomId, {
    count: r.cap,
    bunk: r.bunk,
    occupiedIndexes: r.occupied,
    maintenanceIndexes: r.maint,
  })
  return {
    id: roomId,
    code: r.code,
    buildingId: 'A',
    floorId: 'A1',
    capacity: r.cap,
    occupants: r.occupied.length,
    hasBunkBeds: r.bunk,
    pricePerMonth: 750000,
    status: roomStatus(beds),
    beds,
  }
})

// ─── Aggregate all rooms ──────────────────────────────────────────────────

export const MOCK_DORM_ROOMS: DormRoom[] = [...A1_ROOMS, ...A2_ROOMS]

// ─── Pricing config ────────────────────────────────────────────────────────

export const PRICING_CONFIG = {
  '6months': { labelKey: 'dormRegistration.pricingPeriods.sixMonths', months: 6 },
  '1year': { labelKey: 'dormRegistration.pricingPeriods.oneYear', months: 12 },
} as const
