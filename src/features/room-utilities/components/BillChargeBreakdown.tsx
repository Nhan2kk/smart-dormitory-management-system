import { ChevronDown, Droplets, Zap } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { RoomUtilityCharge, RoomUtilityChargeLine } from '../../../common/types'
import { formatMoney } from '../utils/bill-stage'

const ICONS = { ELECTRICITY: Zap, WATER: Droplets } as const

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
    <section className="border-app-border rounded-lg border">
      <h3 className="text-app border-app-border border-b px-3 py-2 font-semibold">
        {t('roomUtility.charges.title')}
      </h3>
      <ul className="divide-app-border divide-y">
        {charges.map((c) => (
          <ChargeRow key={c.commodity} charge={c} money={money} number={number} />
        ))}
      </ul>
      <div className="border-app-border bg-surface-muted flex items-center justify-between rounded-b-lg border-t px-3 py-2">
        <span className="text-app font-semibold">{t('roomUtility.charges.total')}</span>
        <span className="text-app text-lg font-semibold">{money(total)}</span>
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
    <li className="px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Icon size={16} className="text-app-muted shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-app font-medium">{t(`roomUtility.charges.${charge.commodity}`)}</p>
            <p className="text-app-muted text-sm">
              {number(charge.consumption)} {charge.unit}
            </p>
          </div>
        </div>
        <span className="text-app shrink-0 font-semibold">{money(charge.amount)}</span>
      </div>
      {hasTiers && (
        <>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="text-primary mt-1 flex items-center gap-1 text-sm"
          >
            <ChevronDown
              size={14}
              className={`transition-transform ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
            {t(open ? 'roomUtility.charges.hideTiers' : 'roomUtility.charges.showTiers')}
          </button>
          {open && (
            <table className="mt-2 w-full text-sm">
              <tbody>
                {charge.lines.map((line, index) => (
                  <tr key={index} className="text-app-muted">
                    <td className="py-0.5 pr-2">
                      {t('roomUtility.charges.tier', { index: index + 1 })}
                      <span className="block text-xs">{tierRange(line, charge.unit, number, t)}</span>
                    </td>
                    <td className="py-0.5 pr-2 text-right whitespace-nowrap">
                      {number(line.quantity)} × {money(line.unitPrice)}
                    </td>
                    <td className="text-app py-0.5 text-right whitespace-nowrap">
                      {money(line.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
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
