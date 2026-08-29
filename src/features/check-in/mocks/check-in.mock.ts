import type { CheckInRecord } from '../types'

export const MOCK_PENDING_CHECK_IN: CheckInRecord = {
  id: 'CI-2023-001',
  registrationId: 'REG-2023-991',
  studentId: '20123456',
  studentName: 'Nguyễn Văn A',
  roomCode: 'A1.04',
  bedCode: 'A1.04-01',
  location: 'Khu trung tâm / Tòa A / Tầng 1',
  expectedCheckInDate: '2023-09-01T08:00:00Z',
  stayStartDate: '2023-09-01T00:00:00Z',
  status: 'pending',
  initialElectricity: 1250,
  initialWater: 450,
  depositPaid: 500000,
  hasSignature: false,
  assets: [
    { id: 'AST-01', name: 'Giường đơn', category: 'Nội thất', quantity: 1, status: 'unchecked' },
    { id: 'AST-02', name: 'Tủ quần áo cá nhân', category: 'Nội thất', quantity: 1, status: 'unchecked' },
    { id: 'AST-03', name: 'Bàn học & Ghế', category: 'Nội thất', quantity: 1, status: 'unchecked' },
    { id: 'AST-04', name: 'Máy lạnh', category: 'Điện lạnh', quantity: 1, status: 'unchecked' },
    { id: 'AST-05', name: 'Quạt trần', category: 'Điện', quantity: 1, status: 'unchecked' },
    { id: 'AST-06', name: 'Thiết bị vệ sinh', category: 'Khác', quantity: 1, status: 'unchecked' },
    { id: 'AST-07', name: 'Chìa khóa phòng', category: 'Khác', quantity: 1, status: 'unchecked' },
  ],
}
