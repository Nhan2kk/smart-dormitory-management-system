import type { Bill } from './bill.type'
import type { RoomUtilityAccount } from './room-utility.type'

/** Hóa đơn điện nước phòng chưa đóng, rút gọn cho màn gửi yêu cầu chuyển/trả phòng. */
export type UnpaidUtilityBill = {
  id: string
  roomCode: string
  periodFrom: string
  periodTo: string
  dueAt: string
  amount: number
}

/** Điều kiện gửi yêu cầu chuyển/trả phòng: bàn giao trưởng phòng và hết công nợ. */
export type DepartureCheck = {
  ready: boolean
  /** Đang là trưởng phòng và phòng còn người khác. */
  needsHandover: boolean
  account: RoomUtilityAccount | null
  utilityBills: UnpaidUtilityBill[]
  /** Hóa đơn cá nhân chưa thanh toán. */
  bills: Bill[]
}
