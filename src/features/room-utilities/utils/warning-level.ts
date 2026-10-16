import type { RoomUtilityBill } from '../../../common/types'

/** Mức 1 dùng cho cả "sắp hết hạn" và "vừa quá hạn" (trước mốc mức 2): đổi nhãn theo trạng thái. */
export const levelLabelKey = (bill: Pick<RoomUtilityBill, 'status' | 'warningLevel'>) =>
  bill.status === 'OVERDUE' && bill.warningLevel === 1
    ? 'roomUtility.levels.overdue1'
    : `roomUtility.levels.${bill.warningLevel}`
