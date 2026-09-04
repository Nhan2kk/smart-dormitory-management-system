import type { RoomCheckoutRequest } from '../common/types'

const NAMES = [
  'Trần Thị Mai Anh',
  'Nguyễn Văn Minh',
  'Lê Thị Thu Hà',
  'Phạm Quốc Bảo',
  'Hoàng Thị Kim Ngân',
  'Đỗ Minh Quân',
  'Vũ Thị Phương Linh',
  'Ngô Thành Đạt',
  'Bùi Thanh Huyền',
  'Trương Hoàng Phúc',
  'Đặng Mỹ Duyên',
  'Phan Quốc Việt',
  'Võ Minh Châu',
  'Nguyễn Đức Anh',
  'Trần Gia Hân',
  'Lê Anh Khoa',
  'Huỳnh Bảo Ngọc',
  'Phạm Tuấn Kiệt',
]

const STATUSES: RoomCheckoutRequest['status'][] = [
  'pending',
  'approved',
  'pending',
  'rejected',
  'approved',
  'pending',
  'rejected',
  'approved',
  'approved',
  'pending',
  'approved',
  'approved',
  'rejected',
  'pending',
  'approved',
  'pending',
  'approved',
  'approved',
]

const ROOMS = ['A101', 'B205', 'A103', 'C301', 'A205', 'B101', 'B203', 'C102']
const REASONS = [
  'Do chuyển trường sang cơ sở khác.',
  'Đã hoàn thành chương trình học và kết thúc thời gian lưu trú.',
  'Chuyển về ở cùng gia đình để thuận tiện đi lại.',
  'Thay đổi kế hoạch học tập trong học kỳ tới.',
]

export const MOCK_ROOM_CHECKOUT_REQUESTS: RoomCheckoutRequest[] = NAMES.map((name, index) => {
  const room = ROOMS[index % ROOMS.length]
  const day = 20 - index
  const submittedAt = `2026-08-${String(Math.max(day, 3)).padStart(2, '0')}T${String(9 + (index % 7)).padStart(2, '0')}:30:00+07:00`
  return {
    id: `YCTP${String(index + 1).padStart(3, '0')}`,
    studentCode: `SV${String(1234 + index).padStart(6, '0')}`,
    studentName: name,
    faculty: index % 2 === 0 ? 'Công nghệ thông tin' : 'Kinh tế',
    className: index % 2 === 0 ? 'K67CNTT1' : 'K66QTKD2',
    phone: `09${String(12345678 + index).padStart(8, '0')}`,
    email: `student${1234 + index}@stu.dn.edu.vn`,
    room,
    floor: `T${room[1]}`,
    bed: `Giường ${String((index % 4) + 1).padStart(2, '0')}`,
    building: `Tòa ${room[0]}`,
    submittedAt,
    expectedCheckoutDate: `2026-08-${String(22 + (index % 8)).padStart(2, '0')}`,
    status: STATUSES[index],
    reason: REASONS[index % REASONS.length],
    studentNote: index % 3 === 0 ? '-' : 'Đã sắp xếp bàn giao đầy đủ tài sản trong phòng.',
    attachments:
      index === 0
        ? [
            { id: 'CT-ATT-01', name: 'don_tra_phong.pdf', size: '245 KB', kind: 'document' },
            { id: 'CT-ATT-02', name: 'giay_xac_nhan.pdf', size: '1.2 MB', kind: 'image' },
          ]
        : [],
    history: [
      {
        id: `CT-HIS-${index}`,
        labelKey: 'roomCheckout.history.submitted',
        occurredAt: submittedAt,
        state: 'completed',
      },
      ...(STATUSES[index] === 'pending'
        ? [
            {
              id: `CT-WAIT-${index}`,
              labelKey: 'roomCheckout.history.awaitingApproval',
              state: 'current' as const,
            },
          ]
        : []),
    ],
  }
})
