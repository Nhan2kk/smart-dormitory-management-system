export type RevenueCategory = 'room' | 'utilities' | 'services' | 'penalties'

export interface RevenueSnapshot {
  id: string
  academicYear: string
  semester: 'semester_1' | 'semester_2'
  year: number
  month: number
  building: string
  room: string
  category: RevenueCategory
  amount: number
}
