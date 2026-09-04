import type {
  SupportMaintenanceIssueType,
  SupportMaintenancePriority,
  SupportMaintenanceRequest,
  SupportMaintenanceStatus,
} from '../common/types'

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
]

const ISSUES: Array<{
  titleKey: string
  descriptionKey: string
  type: SupportMaintenanceIssueType
}> = [
  {
    titleKey: 'supportMaintenance.mock.light.title',
    descriptionKey: 'supportMaintenance.mock.light.description',
    type: 'electrical',
  },
  {
    titleKey: 'supportMaintenance.mock.water.title',
    descriptionKey: 'supportMaintenance.mock.water.description',
    type: 'plumbing',
  },
  {
    titleKey: 'supportMaintenance.mock.wifi.title',
    descriptionKey: 'supportMaintenance.mock.wifi.description',
    type: 'internet',
  },
  {
    titleKey: 'supportMaintenance.mock.door.title',
    descriptionKey: 'supportMaintenance.mock.door.description',
    type: 'doorLock',
  },
  {
    titleKey: 'supportMaintenance.mock.airConditioner.title',
    descriptionKey: 'supportMaintenance.mock.airConditioner.description',
    type: 'appliance',
  },
  {
    titleKey: 'supportMaintenance.mock.hotWater.title',
    descriptionKey: 'supportMaintenance.mock.hotWater.description',
    type: 'plumbing',
  },
  {
    titleKey: 'supportMaintenance.mock.socket.title',
    descriptionKey: 'supportMaintenance.mock.socket.description',
    type: 'electrical',
  },
  {
    titleKey: 'supportMaintenance.mock.fan.title',
    descriptionKey: 'supportMaintenance.mock.fan.description',
    type: 'appliance',
  },
]

const FIRST_STATUSES: SupportMaintenanceStatus[] = [
  'pending',
  'approved',
  'pending',
  'rejected',
  'approved',
  'pending',
  'pending',
  'approved',
]
const EXTRA_STATUSES: SupportMaintenanceStatus[] = [
  ...Array<SupportMaintenanceStatus>(10).fill('pending'),
  ...Array<SupportMaintenanceStatus>(15).fill('approved'),
  ...Array<SupportMaintenanceStatus>(3).fill('rejected'),
]
const STATUSES = [...FIRST_STATUSES, ...EXTRA_STATUSES]
const PRIORITIES: SupportMaintenancePriority[] = ['high', 'high', 'medium', 'low']

export const MOCK_SUPPORT_MAINTENANCE_REQUESTS: SupportMaintenanceRequest[] = Array.from(
  { length: 36 },
  (_, index) => {
    const issue = ISSUES[index % ISSUES.length]
    const studentName = NAMES[index % NAMES.length]
    const submittedDay = Math.max(1, 20 - Math.floor(index / 2))
    const submittedAt = `2026-08-${String(submittedDay).padStart(2, '0')}T${String(9 + (index % 7)).padStart(2, '0')}:30:00+07:00`
    const building = `Tòa ${['A', 'B', 'A', 'C'][index % 4]}`
    const room = `${building.slice(-1)}${String(101 + ((index * 17) % 305)).padStart(3, '0')}`
    return {
      id: `YCBT${String(index + 1).padStart(3, '0')}`,
      studentCode: `SV${String(1234 + index).padStart(6, '0')}`,
      studentName,
      faculty: index % 2 === 0 ? 'Công nghệ thông tin' : 'Kinh tế',
      className: index % 2 === 0 ? 'K67CNTT1' : 'K66QTKD2',
      phone: `09${String(12345678 + index).padStart(8, '0')}`,
      email: `student${1234 + index}@stu.dn.edu.vn`,
      titleKey: issue.titleKey,
      descriptionKey: issue.descriptionKey,
      issueType: issue.type,
      priority: PRIORITIES[index % PRIORITIES.length],
      status: STATUSES[index],
      building,
      room,
      submittedAt,
      attachmentNames: index === 0 ? ['den_phong.jpg', 'cong_tac.jpg'] : [],
      history: [
        {
          id: `SM-HIS-${index}`,
          labelKey: 'supportMaintenance.history.submitted',
          occurredAt: submittedAt,
          state: 'completed',
        },
        ...(STATUSES[index] === 'pending'
          ? [
              {
                id: `SM-WAIT-${index}`,
                labelKey: 'supportMaintenance.history.awaitingApproval',
                state: 'current' as const,
              },
            ]
          : []),
      ],
    }
  },
)
