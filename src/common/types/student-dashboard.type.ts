export type StudentDashboardProfile = {
  studentCode: string
  faculty: string
  major: string
  academicYear: string
  email: string
  phone: string
}

export type StudentDashboardResidence = {
  room: string
  bed: string
  roomType: string
  building: string
  checkInDate: string
  expiryDate: string
  remainingDays: number
}

export type StudentDashboardUsage = {
  day: string
  electricity: number
  water: number
}

export type StudentDashboardPayment = {
  labelKey: string
  amount: number
}

export type StudentDashboardSummary = {
  temperature: number
  weatherKey: string
  unreadNotifications: number
  electricity: number
  water: number
}
