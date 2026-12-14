import { httpClient } from '../../../common/services/axios'
import type {
  RoomUtilityAccount,
  PaginatedResponse,
  RoomUtilityBill,
  RoomUtilityBillPageQuery,
  RoomUtilityCashPayment,
  RoomUtilityClosingStatus,
  RoomUtilityHandover,
  RoomUtilityPolicy,
  RoomUtilityPreview,
  RoomUtilityReport,
  RoomUtilitySchedule,
  RoomUtilityScheduleInput,
  RoomUtilitySchedulePreview,
} from '../../../common/types'
import type {
  SepayQr,
  SepayStatusSnapshot,
} from '../../../common/components/SepayPayment/useSepayPayment'

/** Đọc dữ liệu: POST (bộ lọc nằm trong body). Không dùng GET. */
const post = <T>(path: string, body: object = {}) =>
  httpClient<T>(path, { method: 'POST', body: JSON.stringify(body) })
/** Đổi trạng thái: PATCH. */
const patch = <T>(path: string, body: object) =>
  httpClient<T>(path, { method: 'PATCH', body: JSON.stringify(body) })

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
  /** Khởi tạo mốc đầu kỳ cho nhiều phòng một lần (cùng một transaction ở backend). */
  initializeMany: (rooms: { roomId: string; from: string }[]) =>
    post<RoomUtilityAccount[]>(admin + '/initialize-many', { rooms }),
  /** Trạng thái chốt của từng phòng: sẵn sàng hay còn thiếu điều kiện gì. */
  closingStatus: () => post<RoomUtilityClosingStatus[]>(admin + '/closing-status'),
  confirmDebt: (roomId: string, note: string) =>
    post<RoomUtilityAccount>(admin + '/confirm-debt', { roomId, note }),
  propose: (roomId: string, studentId: string) =>
    post<RoomUtilityAccount>(student + '/propose', { roomId, studentId }),
  cancel: (roomId: string) => post<RoomUtilityAccount>(student + '/cancel', { roomId }),
  respond: (roomId: string, accept: boolean) =>
    post<RoomUtilityAccount>(student + (accept ? '/accept' : '/reject'), { roomId }),
  history: (roomId: string, isStudent = false) =>
    post<RoomUtilityHandover[]>((isStudent ? student : admin) + '/history', { roomId }),
  /** Hóa đơn của phòng sinh viên đang đăng nhập (mọi kỳ, mới nhất trước). */
  studentBills: () => post<RoomUtilityBill[]>(student + '/search', { debtOnly: false }),
  /** BQL tìm hóa đơn theo trang: phòng, trạng thái, kỳ lưu trú, còn báo cáo chờ xét. */
  searchBills: (query: RoomUtilityBillPageQuery = {}) =>
    post<PaginatedResponse<RoomUtilityBill>>(admin + '/search', { debtOnly: false, ...query }),
  /** Chi tiết một hóa đơn (BQL). */
  bill: (id: string) => post<RoomUtilityBill>(admin + '/bill', { id }),
  preview: (roomId: string, to: string, finalSettlement = false) =>
    post<RoomUtilityPreview>(admin + '/preview', { roomId, to, finalSettlement }),
  issue: (roomId: string, to: string, finalSettlement = false) =>
    post<RoomUtilityBill>(admin + '/issue', { roomId, to, finalSettlement }),

  // ── Cấu hình lịch chốt và quy định ──────────────────────────────────────────────
  schedules: () => post<RoomUtilitySchedule[]>(schedule + '/search'),
  configure: (data: RoomUtilityScheduleInput) =>
    post<RoomUtilitySchedule>(schedule + '/configure', data),
  /** Tính thử các mốc của cấu hình đang nhập cho một tháng mẫu (yyyy-MM). */
  previewSchedule: (data: RoomUtilityScheduleInput, month: string) =>
    post<RoomUtilitySchedulePreview>(schedule + '/preview', { schedule: data, month }),
  /** Quy định đang áp dụng (sinh viên). */
  policy: () => post<RoomUtilityPolicy>(student + '/policy'),

  // ── Thanh toán ──────────────────────────────────────────────────────────────────
  payment: (id: string) => post<SepayQr>(student + '/payment', { id }),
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

  // ── Báo cáo tách trách nhiệm ────────────────────────────────────────────────────
  /** Sinh viên báo một người trong phòng (đã qua ngày thanh toán mà phòng chưa đóng). */
  report: (billId: string, accusedStudentId: string, content: string) =>
    post<RoomUtilityReport>(student + '/report', { billId, accusedStudentId, content }),
  withdrawReport: (id: string) => patch<RoomUtilityReport>(student + '/report/withdraw', { id }),
  reports: (billId: string, isStudent = false) =>
    post<RoomUtilityReport[]>((isStudent ? student : admin) + '/reports', { id: billId }),
  pendingReports: () => post<RoomUtilityReport[]>(admin + '/reports/pending'),
  reviewReport: (id: string, decision: 'ACCEPTED' | 'REJECTED', note: string) =>
    patch<RoomUtilityReport>(admin + '/reports/review', { id, decision, note }),
}
