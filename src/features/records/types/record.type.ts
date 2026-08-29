export type RecordType = 'new' | 'extension' | 'room_transfer' | 'bed_transfer';
export type RecordStatus = 'draft' | 'pending_payment' | 'active' | 'expired' | 'ended' | 'cancelled';
export type PaymentStatus = 'completed' | 'pending' | 'none';

export interface ResidencyRecord {
  id: string;
  contractCode: string;
  recordType: RecordType;
  studentName: string;
  studentId: string;
  className: string;
  buildingName: string;
  roomCode: string; // Tầng/Phòng
  roomType: string;
  bedCode: string; // Số giường
  area: number;
  
  // Thời gian & Trạng thái
  createdAt: string;
  startDate: string;
  endDate: string;
  durationMonths: number;
  status: RecordStatus;
  
  // Thanh toán
  roomPrice: number;
  deposit: number;
  totalAmount: number;
  paymentStatus: PaymentStatus;
  paymentDate?: string;
  paymentMethod?: string;
  
  // Bổ sung cho các nghiệp vụ
  registrationId?: string;
  
  // Gia hạn
  extensionDate?: string;
  newExtensionDuration?: number;
  extensionReason?: string;
  extensionBy?: string;
  
  // Chuyển phòng / Chuyển giường
  oldLocation?: {
    buildingName: string;
    roomCode: string;
    bedCode: string;
  };
  newLocation?: {
    buildingName: string;
    roomCode: string;
    bedCode: string;
  };
  transferReason?: string;
  
  // Kết thúc
  actualCheckoutDate?: string;
  endedDate?: string;
  endedReason?: string;
  
  // Hủy
  cancelledDate?: string;
  cancelledBy?: string;
  cancelReason?: string;
  
  // Log
  createdBy?: string;
  approvedBy?: string;
  updatedAt?: string;
  updatedBy?: string;
}
