export type BillType = 'maintenanceCost' | 'checkoutSettlement'
export type BillSourceType = 'supportMaintenanceRequest' | 'roomCheckoutRequest'
export type BillStatus = 'pending' | 'paid' | 'failed' | 'cancelled'

export type Bill = {
  id: string
  studentId: string
  studentCode: string
  studentName: string
  billType: BillType
  sourceType: BillSourceType
  sourceId: string
  title: string
  relatedAsset: string | null
  amount: number
  dueDate: string | null
  status: BillStatus
  paymentMethod: string | null
  paidAt: string | null
  createdBy: string | null
  createdAt: string
  updatedAt: string
}
