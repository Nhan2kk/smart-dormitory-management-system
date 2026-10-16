/** Niên khóa (năm học nhập học) bắt đầu từ tháng 8 (giờ Việt Nam), dạng "2026-2027" — khớp với StudentCohortResolver ở backend. */
export function currentSchoolYear(now = new Date()): string {
  const vn = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Ho_Chi_Minh' }))
  const start = vn.getMonth() >= 7 ? vn.getFullYear() : vn.getFullYear() - 1
  return `${start}-${start + 1}`
}

/** Niên khóa hiện tại và 5 niên khóa trước đó (từ năm 1 đến năm 6). */
export function schoolYearOptions(current = currentSchoolYear()): string[] {
  const start = Number(current.slice(0, 4))
  return Array.from({ length: 6 }, (_, index) => start - index).map(
    (year) => `${year}-${year + 1}`,
  )
}
