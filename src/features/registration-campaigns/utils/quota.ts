/** Chỉ tiêu tòa người dùng đã nhập; null = chưa chỉnh, lấy đúng số giường còn trống của tòa. */
export type BuildingQuotaDraft = Record<string, number | null>

export type QuotaInput = {
  /** Số giường còn trống theo tòa (buildingId → số giường); null khi chưa tải xong. */
  freeBeds: Record<string, number> | null
  allBuildings: boolean
  buildingQuotas: BuildingQuotaDraft
  /** Tổng chỉ tiêu đã nhập; null = chưa chỉnh, tự lấy mức tối đa của phạm vi. */
  totalQuota: number | null
}

export type QuotaLimits = {
  /** Các tòa trong phạm vi "Chọn tòa" (bỏ tòa không còn hoạt động). */
  buildingQuotas: Array<{ buildingId: string; quota: number; freeBeds: number }>
  /** Giường còn trống trong phạm vi đang chọn. */
  scopeFreeBeds: number
  /** Tổng chỉ tiêu các tòa đã nhập; bằng scopeFreeBeds khi phạm vi toàn KTX. */
  allocated: number
  total: number
  /** Tòa có chỉ tiêu vượt số giường còn trống. */
  overBuildingIds: string[]
  totalOverFree: boolean
  /** Tổng chỉ tiêu không vượt giường trống nhưng vượt tổng chỉ tiêu các tòa. */
  totalOverAllocated: boolean
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** Giá trị và mức tối đa của tổng chỉ tiêu và chỉ tiêu từng tòa; null khi chưa có số giường trống. */
export function resolveQuota(input: QuotaInput): QuotaLimits | null {
  const { freeBeds } = input
  if (!freeBeds) return null
  const buildingQuotas = input.allBuildings
    ? []
    : Object.entries(input.buildingQuotas)
        .filter(([buildingId]) => buildingId in freeBeds)
        .map(([buildingId, quota]) => ({
          buildingId,
          quota: quota ?? freeBeds[buildingId],
          freeBeds: freeBeds[buildingId],
        }))
  const scopeFreeBeds = input.allBuildings
    ? sum(Object.values(freeBeds))
    : sum(buildingQuotas.map((item) => item.freeBeds))
  const allocated = input.allBuildings
    ? scopeFreeBeds
    : sum(buildingQuotas.map((item) => item.quota))
  const total = input.totalQuota ?? Math.min(allocated, scopeFreeBeds)
  return {
    buildingQuotas,
    scopeFreeBeds,
    allocated,
    total,
    overBuildingIds: buildingQuotas
      .filter((item) => item.quota > item.freeBeds)
      .map((item) => item.buildingId),
    totalOverFree: total > scopeFreeBeds,
    totalOverAllocated: total <= scopeFreeBeds && total > allocated,
  }
}
