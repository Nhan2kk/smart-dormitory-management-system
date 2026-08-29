import type { AssetRecord, BedRecord } from '../types/asset.type'

export const MOCK_ASSETS: AssetRecord[] = [
  {
    id: 'asset-01',
    code: 'TS-A-101-01',
    name: 'Máy lạnh Panasonic 1.5HP',
    type: 'Máy lạnh',
    buildingId: 'A',
    buildingName: 'Tòa A',
    floorId: 'F1',
    floorName: 'Tầng 1',
    roomId: 'room-01',
    roomCode: 'A-101',
    condition: 'good',
    status: 'active',
    inUseDate: '2023-01-15',
    createdBy: 'admin',
    createdAt: '2023-01-15T08:00:00Z',
    updatedBy: 'admin',
    updatedAt: '2023-01-15T08:00:00Z',
  },
  {
    id: 'asset-02',
    code: 'TS-A-101-02',
    name: 'Quạt trần Panasonic',
    type: 'Quạt',
    buildingId: 'A',
    buildingName: 'Tòa A',
    floorId: 'F1',
    floorName: 'Tầng 1',
    roomId: 'room-01',
    roomCode: 'A-101',
    condition: 'damaged',
    status: 'inactive',
    inUseDate: '2023-01-15',
    createdBy: 'admin',
    createdAt: '2023-01-15T08:00:00Z',
    updatedBy: 'admin',
    updatedAt: '2023-06-20T14:30:00Z',
  },
]

export const MOCK_BEDS: BedRecord[] = [
  {
    id: 'bed-01',
    code: 'TS-A-101-G01',
    name: 'Giường tầng sinh viên (Khung sắt)',
    type: 'Giường',
    buildingId: 'A',
    buildingName: 'Tòa A',
    floorId: 'F1',
    floorName: 'Tầng 1',
    roomId: 'room-01',
    roomCode: 'A-101',
    condition: 'good',
    status: 'active',
    inUseDate: '2023-01-15',
    createdBy: 'admin',
    createdAt: '2023-01-15T08:00:00Z',
    updatedBy: 'admin',
    updatedAt: '2023-01-15T08:00:00Z',
    
    bedCode: 'G01',
    position: 'Góc trái, gần cửa sổ',
    bedType: 'bunk',
    bedLevel: 'bottom',
    bedStatus: 'occupied',
    currentStudentId: 'SV001',
    currentStudentName: 'Nguyễn Văn A',
    startDate: '2023-09-01',
    endDate: '2024-06-30',
    recordId: 'HS-2023-001',
    studentHistory: [
      {
        id: 'hist-01',
        studentId: 'SV999',
        studentName: 'Trần Văn Cũ',
        startDate: '2022-09-01',
        endDate: '2023-06-30',
      }
    ],
    maintenanceHistory: [],
    statusHistory: [
      {
        id: 'sh-01',
        date: '2023-09-01T08:00:00Z',
        oldStatus: 'empty',
        newStatus: 'occupied',
        reason: 'Sinh viên nhận giường',
        changedBy: 'admin',
      }
    ]
  },
  {
    id: 'bed-02',
    code: 'TS-A-101-G02',
    name: 'Giường tầng sinh viên (Khung sắt)',
    type: 'Giường',
    buildingId: 'A',
    buildingName: 'Tòa A',
    floorId: 'F1',
    floorName: 'Tầng 1',
    roomId: 'room-01',
    roomCode: 'A-101',
    condition: 'maintenance',
    status: 'active',
    inUseDate: '2023-01-15',
    createdBy: 'admin',
    createdAt: '2023-01-15T08:00:00Z',
    updatedBy: 'admin',
    updatedAt: '2023-11-10T09:00:00Z',
    
    bedCode: 'G02',
    position: 'Góc trái, gần cửa sổ',
    bedType: 'bunk',
    bedLevel: 'top',
    bedStatus: 'maintenance',
    studentHistory: [],
    maintenanceHistory: [
      {
        id: 'mh-01',
        date: '2023-11-10',
        description: 'Sửa mối hàn bị bung ở lan can',
        status: 'pending'
      }
    ],
    statusHistory: [
      {
        id: 'sh-02',
        date: '2023-11-10T09:00:00Z',
        oldStatus: 'empty',
        newStatus: 'maintenance',
        reason: 'Phát hiện hỏng lan can',
        changedBy: 'admin',
      }
    ]
  }
]
