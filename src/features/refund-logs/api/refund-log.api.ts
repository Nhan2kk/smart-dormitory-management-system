import { httpClient } from '../../../common/services/axios'

/** Nghiệp vụ làm phát sinh khoản hoàn tiền. */
export type RefundSource = 'ROOM_CHECKOUT' | 'ROOM_TRANSFER'

/** Một lần KTX hoàn tiền cho sinh viên (chụp lại thông tin tại thời điểm hoàn). */
export type RefundLogItem = {
  id: string
  /** Mã hoàn tiền, ví dụ HT-20261017-4F9A2C. */
  refundCode: string
  source: RefundSource
  requestId: string
  roomCode: string | null
  /** Phòng chuyển đến (chỉ chuyển phòng). */
  targetRoomCode: string | null
  studentId: string
  studentCode: string | null
  studentName: string | null
  accountHolder: string | null
  accountNumber: string | null
  bankName: string | null
  bankBranch: string | null
  /** Hoàn cho khoản nào. */
  depositAmount: number | null
  rentAmount: number | null
  priceDifferenceAmount: number | null
  /** Phần đã cấn trừ vào hóa đơn còn nợ, không chi ra. */
  debtOffsetAmount: number | null
  /** Số tiền thực chuyển cho sinh viên. */
  amount: number
  refundedAt: string
  refundedByUsername: string | null
  refundedByName: string | null
  proofCount: number
  note: string | null
}

export type RefundLogDetail = {
  item: RefundLogItem
  proofs: { id: string; name: string; size: string; kind: string; url: string }[]
}

export type RefundLogSearch = {
  keyword?: string
  source?: RefundSource
  /** yyyy-MM-dd theo giờ Việt Nam. */
  fromDate?: string
  toDate?: string
}

export type RefundLogSearchResult = {
  items: RefundLogItem[]
  count: number
  totalAmount: number
}

const BASE = '/management/refund-logs'

/** Đọc dữ liệu dùng POST, không dùng GET. */
export const refundLogApi = {
  search: (body: RefundLogSearch) =>
    httpClient<RefundLogSearchResult>(`${BASE}/search`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  detail: (id: string) =>
    httpClient<RefundLogDetail>(`${BASE}/detail`, {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),
}
