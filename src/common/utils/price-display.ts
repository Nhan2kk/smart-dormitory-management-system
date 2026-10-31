export class PriceDisplay {
  static range(range?: { min: number | null; max: number | null } | null): string {
    if (range?.min == null || range.max == null) return '—'
    const format = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)} đ`
    return range.min === range.max
      ? format(range.min)
      : `${format(range.min)} – ${format(range.max)}`
  }
}
