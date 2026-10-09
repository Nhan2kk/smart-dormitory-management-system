import type { TFunction } from 'i18next'

/** Mã nhóm đối tượng áp dụng cho mọi khóa. */
export const ALL_AUDIENCE_CODE = 'ALL'

/** Năm học bắt đầu từ tháng 8 (giống BE): 09/2026 → "2026-2027". */
export function academicYearStart(date = new Date()) {
  return date.getMonth() + 1 >= 8 ? date.getFullYear() : date.getFullYear() - 1
}

/** Các khóa gần nhất (năm học nhập học), mới nhất trước: năm nhất, năm hai… */
export function cohortOptions(count = 6) {
  const current = academicYearStart()
  return Array.from({ length: count }, (_, index) => {
    const start = current - index
    return { code: `${start}-${start + 1}`, yearOfStudy: index + 1 }
  })
}

export function yearOfStudy(code: string) {
  const start = Number.parseInt(code.slice(0, 4), 10)
  return Number.isFinite(start) ? Math.max(1, academicYearStart() - start + 1) : null
}

/** "Khóa 2026-2027 (năm 1)" hoặc "Tất cả các khóa". */
export function cohortLabel(code: string, t: TFunction) {
  if (code === ALL_AUDIENCE_CODE) return t('registrationCampaign.cohort.all')
  const year = yearOfStudy(code)
  return year
    ? t('registrationCampaign.cohort.label', { cohort: code, year })
    : t('registrationCampaign.cohort.short', { cohort: code })
}
