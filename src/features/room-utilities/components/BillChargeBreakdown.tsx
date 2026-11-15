import { ChevronDown, Droplets, Zap } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { RoomUtilityCharge, RoomUtilityChargeLine } from '../../../common/types'
import { formatMoney } from '../utils/bill-stage'

const ICONS = { ELECTRICITY: Zap, WATER: Droplets } as const
/** Ô biểu tượng theo loại: điện tông vàng, nước tông xanh (cùng tông với thẻ thống kê). */
const ICON_TONE = { ELECTRICITY: 'soft-warning', WATER: 'soft-secondary' } as const

/**
 * Bảng tách tiền của hóa đơn: tiền điện, tiền nước (sản lượng và thành tiền, mở được từng bậc giá),
 * rồi tổng cộng. Hóa đơn không có chi tiết (quyết toán 0 ₫) chỉ hiện tổng.
 */
export function BillChargeBreakdown({
  charges,
  total,
}: {
  charges: RoomUtilityCharge[]
  total: number
}) {
  const { t, i18n } = useTranslation()
  const money = (v: number | null) => formatMoney(v ?? 0, i18n.language)
  const number = (v: number | null) =>
    new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 3 }).format(v ?? 0)

  return (
    <section className="border-app-border overflow-hidden rounded-xl border">
      <h3 className="text-app border-app-border border-b px-4 py-2.5 font-semibold">
        {t('roomUtility.charges.title')}
      </h3>
      <ul className="divide-app-border divide-y">
        {charges.map((c) => (
          <ChargeRow key={c.commodity} charge={c} money={money} number={number} />
        ))}
      </ul>
      <div className="border-app-border bg-primary/8 flex items-center justify-between border-t px-4 py-3">
        <span className="text-app font-semibold">{t('roomUtility.charges.total')}</span>
        <span className="text-primary text-xl font-semibold">{money(total)}</span>
      </div>
    </section>
  )
}

/** Một loại: tên, sản lượng, thành tiền và các bậc giá (ẩn mặc định). */
function ChargeRow({
  charge,
  money,
  number,
}: {
  charge: RoomUtilityCharge
  money: (v: number | null) => string
  number: (v: number | null) => string
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const Icon = ICONS[charge.commodity] ?? Zap
  const hasTiers = charge.lines.length > 0

  return (
    <li className="px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`${ICON_TONE[charge.commodity] ?? 'soft-secondary'} grid h-9 w-9 shrink-0 place-items-center rounded-lg`}
          >
            <Icon size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-app font-medium">{t(`roomUtility.charges.${charge.commodity}`)}</p>
            <p className="text-app-muted text-[13px]">
              {number(charge.consumption)} {charge.unit}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-app font-semibold">{money(charge.amount)}</span>
          {hasTiers && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={t(open ? 'roomUtility.charges.hideTiers' : 'roomUtility.charges.showTiers')}
              title={t(open ? 'roomUtility.charges.hideTiers' : 'roomUtility.charges.showTiers')}
              className={`grid h-7 w-7 place-items-center rounded-full transition-colors ${open ? 'bg-primary text-on-primary' : 'bg-surface-muted text-app-muted hover:text-app'}`}
            >
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>
      {hasTiers && (
        <div
          className={`grid transition-[grid-template-rows] duration-200 ease-out ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        >
          <div className="overflow-hidden">
            <ol className="bg-surface-muted mt-3 space-y-1 rounded-lg p-2 text-[13px]">
              {charge.lines.map((line, index) => (
                <li
                  key={index}
                  className="bg-surface flex items-center justify-between gap-3 rounded-md px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-app font-medium">
                      {t('roomUtility.charges.tier', { index: index + 1 })}
                    </p>
                    <p className="text-app-muted text-xs">
                      {tierRange(line, charge.unit, number, t)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-app font-semibold">{money(line.amount)}</p>
                    <p className="text-app-muted text-xs whitespace-nowrap">
                      {number(line.quantity)} × {money(line.unitPrice)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </li>
  )
}

/** Khoảng sản lượng của một bậc: "0 – 50 kWh" hoặc "Từ 400 kWh" với bậc cuối. */
function tierRange(
  line: RoomUtilityChargeLine,
  unit: string,
  number: (v: number | null) => string,
  t: (key: string, options?: Record<string, unknown>) => string,
) {
  return line.to == null
    ? t('roomUtility.charges.tierFrom', { from: number(line.from), unit })
    : t('roomUtility.charges.tierRange', { from: number(line.from), to: number(line.to), unit })
}
