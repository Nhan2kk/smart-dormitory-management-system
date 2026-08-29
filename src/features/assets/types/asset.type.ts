export type AssetStatus = 'active' | 'inactive'
export type AssetCondition = 'good' | 'damaged' | 'maintenance'

export type BedStatus = 'empty' | 'occupied' | 'reserved' | 'maintenance' | 'inactive'
export type BedType = 'single' | 'bunk'
export type BedLevel = 'top' | 'bottom' | 'none'

export interface AssetRecord {
  id: string
  code: string
  name: string
  type: string
  buildingId: string
  buildingName: string
  floorId: string
  floorName: string
  roomId: string
  roomCode: string
  condition: AssetCondition
  status: AssetStatus
  inUseDate: string
  notes?: string
  createdBy: string
  createdAt: string
  updatedBy: string
  updatedAt: string
}

export interface BedHistoryItem {
  id: string
  studentId: string
  studentName: string
  startDate: string
  endDate?: string
}

export interface BedMaintenanceItem {
  id: string
  date: string
  description: string
  status: 'completed' | 'pending'
  cost?: number
}

export interface BedStatusHistoryItem {
  id: string
  date: string
  oldStatus: BedStatus
  newStatus: BedStatus
  reason: string
  changedBy: string
}

export interface BedRecord extends AssetRecord {
  bedCode: string
  position: string
  bedType: BedType
  bedLevel: BedLevel
  bedStatus: BedStatus
  currentStudentId?: string
  currentStudentName?: string
  startDate?: string
  endDate?: string
  recordId?: string
  studentHistory: BedHistoryItem[]
  maintenanceHistory: BedMaintenanceItem[]
  statusHistory: BedStatusHistoryItem[]
}
