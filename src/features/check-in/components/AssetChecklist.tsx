import {
  AlertCircle,
  Armchair,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Droplets,
  Package,
  Pencil,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { HandoverAsset } from '../../../common/types/check-in.type'

interface AssetChecklistProps {
  assets: HandoverAsset[]
  locked: boolean
  savingAssetId?: string | null
  onMarkOk: (id: string) => void
  onReport: (asset: HandoverAsset) => void
}

const CATEGORY_ICONS = {
  'Nội thất': Armchair,
  'Thiết bị điện': Zap,
  'Thiết bị vệ sinh': Droplets,
  Khác: Package,
} as const

export function AssetChecklist({
  assets,
  locked,
  savingAssetId,
  onMarkOk,
  onReport,
}: AssetChecklistProps) {
  const { t } = useTranslation()
  const categories = Array.from(new Set(assets.map((asset) => asset.category)))
  const [openCategories, setOpenCategories] = useState<string[]>(categories)
  const toggleCategory = (category: string) =>
    setOpenCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    )

  return (
    <section className="border-app-border bg-surface rounded-xl border">
      <div className="border-app-border bg-surface sticky top-0 z-20 flex items-start justify-between gap-3 rounded-t-xl border-b p-4">
        <div>
          <h2 className="text-app text-sm font-semibold">{t('checkIn.assetListTitle')}</h2>
          <p className="text-app-muted mt-1">{t('checkIn.assetListDescription')}</p>
        </div>
        <span className="soft-primary shrink-0 rounded-lg px-3 py-1.5 font-semibold">
          {t('checkIn.checkedProgress', {
            checked: assets.filter((asset) => asset.status !== 'unchecked').length,
            total: assets.length,
          })}
        </span>
      </div>
      <div className="space-y-2 p-3">
        {categories.map((category) => {
          const items = assets.filter((asset) => asset.category === category)
          const isOpen = openCategories.includes(category)
          const Icon = CATEGORY_ICONS[category as keyof typeof CATEGORY_ICONS] ?? Package
          return (
            <div key={category} className="border-app-border overflow-hidden rounded-lg border">
              <button
                type="button"
                onClick={() => toggleCategory(category)}
                className="bg-surface-muted text-app flex w-full items-center gap-2 px-3 py-2.5 text-left font-semibold"
              >
                {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                <Icon className="text-primary" size={16} />
                <span className="flex-1">{category}</span>
                <span className="text-app-muted font-normal">({items.length})</span>
              </button>
              {isOpen && (
                <div className="app-scrollbar overflow-x-auto">
                  <table className="w-full min-w-[990px] table-fixed border-collapse text-left">
                    <colgroup>
                      <col className="w-[60px]" />
                      <col className="w-[180px]" />
                      <col className="w-[160px]" />
                      <col className="w-[190px]" />
                      <col className="w-[120px]" />
                      <col className="w-[280px]" />
                    </colgroup>
                    <thead className="text-app-muted border-app-border border-t">
                      <tr>
                        <th className="px-3 py-2 font-semibold">{t('common.sequenceNumber')}</th>
                        {['asset', 'status', 'note', 'evidence', 'actions'].map((key) => (
                          <th key={key} className="px-3 py-2 font-semibold">
                            {t(`checkIn.assetTable.${key}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((asset) => (
                        <tr key={asset.id} className="border-app-border h-14 border-t">
                          <td
                            data-column="index"
                            className="text-app-muted px-3 py-2.5 text-center"
                          >
                            {assets.findIndex((item) => item.id === asset.id) + 1}
                          </td>
                          <td className="text-app truncate px-3 py-2.5 font-medium">
                            {asset.name}
                            {asset.quantity > 1 && (
                              <span className="text-app-muted ml-1">×{asset.quantity}</span>
                            )}
                          </td>
                          <td data-column="status" className="overflow-hidden px-3 py-2.5">
                            {asset.status === 'ok' && (
                              <Status
                                className="soft-success"
                                icon={<CheckCircle2 size={13} />}
                                label={t('checkIn.assetOk')}
                              />
                            )}
                            {asset.status === 'issue' && (
                              <Status
                                className="soft-warning"
                                icon={<AlertCircle size={13} />}
                                label={t('checkIn.hasIssue')}
                              />
                            )}
                            {asset.status === 'unchecked' && (
                              <span className="status-badge bg-surface-muted text-app-muted min-w-[126px]">
                                {t('checkIn.unchecked')}
                              </span>
                            )}
                          </td>
                          <td className="text-app-muted px-3 py-2.5">
                            <span className="block truncate" title={asset.note}>
                              {asset.note || '—'}
                            </span>
                          </td>
                          <td className="text-app-muted px-3 py-2.5">
                            {asset.evidence?.length
                              ? t('checkIn.imageCount', { count: asset.evidence.length })
                              : '—'}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="grid grid-cols-[128px_104px] items-center gap-2">
                              {!locked && (
                                <button
                                  type="button"
                                  onClick={() => onMarkOk(asset.id)}
                                  disabled={savingAssetId === asset.id}
                                  tabIndex={asset.status === 'ok' ? -1 : 0}
                                  aria-hidden={asset.status === 'ok'}
                                  className={`border-app-border text-success interactive-muted h-9 w-32 whitespace-nowrap rounded-lg border px-2 py-1.5 font-semibold disabled:opacity-50 ${asset.status === 'ok' ? 'invisible' : ''}`}
                                >
                                  {t('checkIn.assetOk')}
                                </button>
                              )}
                              {!locked && (
                                <button
                                  type="button"
                                  onClick={() => onReport(asset)}
                                  disabled={savingAssetId === asset.id}
                                  className={`${asset.status === 'issue' ? 'bg-primary text-on-primary' : 'border-primary text-primary border'} flex h-9 w-[104px] items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 font-semibold disabled:opacity-50`}
                                >
                                  {asset.status === 'issue' && <Pencil size={13} />}
                                  {asset.status === 'issue'
                                    ? t('checkIn.editReport')
                                    : t('checkIn.assetIssue')}
                                </button>
                              )}
                              {locked && (
                                <span className="text-app-muted col-span-2">
                                  {t('checkIn.locked')}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Status({
  className,
  icon,
  label,
}: {
  className: string
  icon: React.ReactNode
  label: string
}) {
  return (
    <span className={`${className} status-badge min-w-[126px] gap-1`}>
      {icon}
      {label}
    </span>
  )
}
