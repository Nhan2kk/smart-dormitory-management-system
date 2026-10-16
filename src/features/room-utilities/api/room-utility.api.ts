import { httpClient } from '../../../common/services/axios'
import type {
  RoomUtilityAccount,
  RoomUtilityBill,
  RoomUtilitySchedule,
  RoomUtilityPreview,
  RoomUtilityHandover,
  RoomUtilityReport,
  RoomUtilityViolation,
  RoomUtilityCashPayment,
} from '../../../common/types'
import type {
  SepayQr,
  SepayStatusSnapshot,
} from '../../../common/components/SepayPayment/useSepayPayment'
const post = <T>(path: string, body: object = {}) =>
  httpClient<T>(path, { method: 'POST', body: JSON.stringify(body) })
const admin = '/management/room-utilities'
const student = '/student/room-utilities'
const schedule = '/management/utility-tariffs/billing-schedule'
export const roomUtilityApi = {
  accounts: () => post<RoomUtilityAccount[]>(admin + '/rooms'),
  detail: (roomId: string, isStudent = false) =>
    post<RoomUtilityAccount>((isStudent ? student : admin) + '/detail', { roomId }),
  mine: () => post<RoomUtilityAccount | null>(student + '/mine'),
  assign: (roomId: string, studentId: string) =>
    post<RoomUtilityAccount>(admin + '/assign', { roomId, studentId }),
  initialize: (roomId: string, from: string) =>
    post<RoomUtilityAccount>(admin + '/initialize', { roomId, from }),
  confirmDebt: (roomId: string, note: string) =>
    post<RoomUtilityAccount>(admin + '/confirm-debt', { roomId, note }),
  propose: (roomId: string, studentId: string) =>
    post<RoomUtilityAccount>(student + '/propose', { roomId, studentId }),
  cancel: (roomId: string) => post<RoomUtilityAccount>(student + '/cancel', { roomId }),
  respond: (roomId: string, accept: boolean) =>
    post<RoomUtilityAccount>(student + (accept ? '/accept' : '/reject'), { roomId }),
  history: (roomId: string, isStudent = false) =>
    post<RoomUtilityHandover[]>((isStudent ? student : admin) + '/history', { roomId }),
  bills: (isStudent = false, roomId?: string, debtOnly = false) =>
    post<RoomUtilityBill[]>((isStudent ? student : admin) + '/search', { roomId, debtOnly }),
  preview: (roomId: string, to: string, finalSettlement = false) =>
    post<RoomUtilityPreview>(admin + '/preview', { roomId, to, finalSettlement }),
  issue: (roomId: string, to: string, finalSettlement = false) =>
    post<RoomUtilityBill>(admin + '/issue', { roomId, to, finalSettlement }),
  schedules: () => post<RoomUtilitySchedule[]>(schedule + '/search'),
  configure: (data: Omit<RoomUtilitySchedule, 'id'>) =>
    post<RoomUtilitySchedule>(schedule + '/configure', data),
  payment: (id: string) => post<SepayQr>(student + '/payment', { id }),
  /** Thành viên báo trưởng phòng đã thu tiền mà chưa đóng (hóa đơn quá hạn, trước mốc ghi lỗi). */
  report: (billId: string, content: string) =>
    post<RoomUtilityReport>(student + '/report', { billId, content }),
  reports: (billId: string, isStudent = false) =>
    post<RoomUtilityReport[]>((isStudent ? student : admin) + '/reports', { id: billId }),
  myViolations: () => post<RoomUtilityViolation[]>(student + '/violations'),
  violations: (roomId?: string) => post<RoomUtilityViolation[]>(admin + '/violations', { roomId }),
  /** BQL thu tiền mặt tại văn phòng kèm số biên lai và chứng từ đã upload. */
  cashPayment: (body: RoomUtilityCashPayment) =>
    post<RoomUtilityBill>(admin + '/cash-payment', body),
  status: async (id: string): Promise<SepayStatusSnapshot> => {
    const s = await post<{ billStatus: string; qrExpiresAt: string | null; serverTime: string }>(
      student + '/payment-status',
      { id },
    )
    return {
      state: s.billStatus === 'PAID' ? 'paid' : 'open',
      qrExpiresAt: s.qrExpiresAt,
      serverTime: s.serverTime,
    }
  },
}
