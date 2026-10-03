import { Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../../common/components'
import type { DataTableColumn } from '../../../common/types'
import type {
  UtilityCommodity,
  UtilityPricingMode,
  UtilityTariffTier,
} from '../../../common/types/utility-tariff.type'

type Props = {
  tiers: UtilityTariffTier[]
  disabled: boolean
  mode: UtilityPricingMode
  commodity: UtilityCommodity
  onChange: (tiers: UtilityTariffTier[]) => void
}

export function TariffTierEditor({ tiers, disabled, mode, commodity, onChange }: Props) {
  const { t } = useTranslation()
  const progressive = mode === 'PROGRESSIVE'
  const priceUnit = t(
    commodity === 'ELECTRICITY'
      ? 'utilityTariff.priceUnitElectricity'
      : 'utilityTariff.priceUnitWater',
  )
  const updatePrice = (index: number, raw: string) =>
    onChange(
      tiers.map((tier, current) =>
        current === index ? { ...tier, unitPrice: raw === '' ? null : Number(raw) } : tier,
      ),
    )
  const updateUpper = (index: number, raw: string) => {
    const next = tiers.map((tier) => ({ ...tier }))
    const upper = raw === '' ? 0 : Number(raw)
    next[index].upperExclusive = upper
    next[index + 1].lowerInclusive = upper
    onChange(next)
  }
  const add = () => {
    const last = tiers.at(-1)
    const lower = last?.lowerInclusive ?? 0
    onChange([
      ...tiers.slice(0, -1),
      { lowerInclusive: lower, upperExclusive: lower + 50, unitPrice: last?.unitPrice ?? null },
      { lowerInclusive: lower + 50, upperExclusive: null, unitPrice: null },
    ])
  }
  const remove = (index: number) => {
    if (tiers.length === 1) return
    const updated = tiers.filter((_, current) => current !== index).map((tier) => ({ ...tier }))
    if (index === 0) updated[0].lowerInclusive = 0
    if (index > 0 && index < tiers.length - 1)
      updated[index - 1].upperExclusive = updated[index].lowerInclusive
    if (index === tiers.length - 1) updated[updated.length - 1].upperExclusive = null
    onChange(updated)
  }

  const columns: DataTableColumn<UtilityTariffTier>[] = progressive
    ? [
        {
          key: 'index',
          header: t('utilityTariff.table.tier'),
          dataColumn: 'index',
          width: 55,
          align: 'center',
          pinned: 'left',
          pinnable: false,
          resizable: false,
          sortable: false,
          showColumnMenu: false,
          render: (_tier, index) => index + 1,
        },
        {
          key: 'lower',
          header: t('utilityTariff.table.lower', {
            unit: commodity === 'ELECTRICITY' ? 'kWh' : 'm³',
          }),
          minWidth: 105,
          render: (tier) => tier.lowerInclusive,
        },
        {
          key: 'upper',
          header: t('utilityTariff.table.upper', {
            unit: commodity === 'ELECTRICITY' ? 'kWh' : 'm³',
          }),
          minWidth: 150,
          render: (tier, index) =>
            index === tiers.length - 1 ? (
              <span className="text-app-muted">{t('utilityTariff.unlimited')}</span>
            ) : (
              <input
                type="number"
                min={tier.lowerInclusive + 0.001}
                step="any"
                disabled={disabled}
                value={tier.upperExclusive ?? ''}
                onChange={(event) => updateUpper(index, event.target.value)}
                aria-label={t('utilityTariff.tierUpper', { number: index + 1 })}
                className="border-app-border bg-surface text-app w-full rounded-lg border px-2 py-1.5"
              />
            ),
        },
        {
          key: 'price',
          header: t('utilityTariff.table.price', { unit: priceUnit }),
          minWidth: 160,
          render: (tier, index) => (
            <input
              type="number"
              min="0"
              step="any"
              disabled={disabled}
              value={tier.unitPrice ?? ''}
              placeholder={t('utilityTariff.enterPrice')}
              onChange={(event) => updatePrice(index, event.target.value)}
              aria-label={`${t('utilityTariff.tierNumber', { number: index + 1 })} ${t('utilityTariff.unitPrice')}`}
              className="border-app-border bg-surface text-app w-full rounded-lg border px-2 py-1.5"
            />
          ),
        },
        {
          key: 'actions',
          header: t('utilityTariff.table.actions'),
          width: 90,
          align: 'center',
          pinnable: false,
          resizable: false,
          sortable: false,
          showColumnMenu: false,
          render: (_tier, index) => (
            <button
              type="button"
              disabled={disabled || tiers.length === 1}
              onClick={() => remove(index)}
              aria-label={t('utilityTariff.removeTier')}
              title={t('utilityTariff.removeTier')}
              className="text-danger rounded-lg p-2 hover:bg-secondary/10 disabled:opacity-40"
            >
              <Trash2 size={16} />
            </button>
          ),
        },
      ]
    : [
        {
          key: 'index',
          header: t('utilityTariff.table.tier'),
          dataColumn: 'index',
          width: 55,
          align: 'center',
          pinned: 'left',
          pinnable: false,
          resizable: false,
          sortable: false,
          showColumnMenu: false,
          render: () => 1,
        },
        {
          key: 'price',
          header: t('utilityTariff.table.price', { unit: priceUnit }),
          minWidth: 180,
          render: (tier) => (
            <input
              type="number"
              min="0"
              step="any"
              disabled={disabled}
              value={tier.unitPrice ?? ''}
              placeholder={t('utilityTariff.enterPrice')}
              onChange={(event) => updatePrice(0, event.target.value)}
              aria-label={t('utilityTariff.unitPrice')}
              className="border-app-border bg-surface text-app w-full rounded-lg border px-2 py-1.5"
            />
          ),
        },
      ]

  return (
    <section className="space-y-2">
      <h3 className="text-app text-sm font-semibold">
        {progressive ? t('utilityTariff.tierList') : t('utilityTariff.flatPrice')}
      </h3>
      <div className="border-app-border overflow-hidden rounded-lg border">
        <DataTable
          rows={tiers}
          columns={columns}
          getRowKey={(tier) => tiers.indexOf(tier)}
          pagination={false}
          minWidth={progressive ? 620 : 300}
          tableId={`management-utility-tariff-tiers-${commodity.toLowerCase()}-${mode.toLowerCase()}`}
          layoutPersistence={{ mode: 'local', scopeKey: 'management' }}
          features={{
            pinning: { enabled: true },
            resizing: { enabled: true },
          }}
        />
      </div>
      {progressive && !disabled && (
        <button
          type="button"
          onClick={add}
          className="border-app-border text-primary inline-flex items-center gap-1 rounded-lg border px-3 py-2 font-medium"
        >
          <Plus size={15} />
          {t('utilityTariff.addTier')}
        </button>
      )}
      {progressive && <p className="text-app-muted">{t('utilityTariff.tierHint')}</p>}
    </section>
  )
}
