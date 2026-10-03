import { Droplets, Info, Plus, Search, Zap } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { UtilityCommodity, UtilityTariff } from '../../../common/types/utility-tariff.type'
import { hasPermission } from '../../../common/utils/permission'
import { utilityTariffApi } from '../api/utility-tariff.api'
import { TariffConfigModal } from '../components/TariffConfigModal'
import { TariffListTable } from '../components/TariffListTable'

type ModalState = { kind: 'create' } | { kind: 'view'; tariff: UtilityTariff } | null
type StatusFilter = 'ALL' | 'ACTIVE' | 'SCHEDULED' | 'SUPERSEDED'

export function UtilityTariffConfigPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const canManage = hasPermission(user, PERMISSIONS.UTILITY_TARIFF_MANAGE)
  const [commodity, setCommodity] = useState<UtilityCommodity>('ELECTRICITY')
  const [tariffs, setTariffs] = useState<UtilityTariff[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [search, setSearch] = useState('')
  const [effectiveFrom, setEffectiveFrom] = useState('')
  const [effectiveUntil, setEffectiveUntil] = useState('')
  const [modal, setModal] = useState<ModalState>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const refresh = useCallback(async () => {
    try {
      setTariffs(await utilityTariffApi.search(commodity))
    } catch (error) {
      notify(getErrorMessage(error), 'error')
    } finally {
      setLoading(false)
    }
  }, [commodity, notify])
  useEffect(() => {
    let cancelled = false
    utilityTariffApi
      .search(commodity)
      .then((items) => {
        if (!cancelled) setTariffs(items)
      })
      .catch((error: unknown) => {
        if (!cancelled) notify(getErrorMessage(error), 'error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [commodity, notify])

  const changeCommodity = (value: UtilityCommodity) => {
    setCommodity(value)
    setLoading(true)
    setStatusFilter('ALL')
    setSearch('')
    setEffectiveFrom('')
    setEffectiveUntil('')
    setModal(null)
  }
  const filtered = tariffs.filter((tariff) => {
    const query = search.trim().toLocaleLowerCase(i18n.language)
    const displayDate = (value: string | null) =>
      value ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}` : ''
    const matchesSearch =
      !query ||
      [
        tariff.createdBy,
        tariff.effectiveFrom,
        tariff.effectiveTo,
        displayDate(tariff.effectiveFrom),
        displayDate(tariff.effectiveTo),
      ]
        .filter(Boolean)
        .some((value) => value!.toLocaleLowerCase(i18n.language).includes(query))
    return (
      matchesSearch &&
      (statusFilter === 'ALL' || tariff.status === statusFilter) &&
      (!effectiveFrom || tariff.effectiveFrom >= effectiveFrom) &&
      (!effectiveUntil || tariff.effectiveFrom <= effectiveUntil)
    )
  })

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 text-[13px]">
      <header className="flex h-14 shrink-0 items-center">
        <h1 className="text-app text-[22px] font-semibold">{t('utilityTariff.title')}</h1>
      </header>

      <div className="border-app-border bg-secondary/10 flex shrink-0 items-start gap-3 rounded-xl border p-3">
        <Info size={18} className="text-primary mt-0.5 shrink-0" />
        <div>
          <p className="text-app font-semibold">{t('utilityTariff.globalScope')}</p>
          <p className="text-app-muted">{t('utilityTariff.estimateNotice')}</p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div
          className="border-app-border flex gap-1 border-b"
          role="tablist"
          aria-label={t('utilityTariff.commodity')}
        >
          {(['ELECTRICITY', 'WATER'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={commodity === value}
              onClick={() => changeCommodity(value)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2 font-medium ${commodity === value ? 'border-primary text-primary' : 'border-transparent text-app-muted hover:text-app'}`}
            >
              {value === 'ELECTRICITY' ? <Zap size={16} /> : <Droplets size={16} />}
              {t(`utilityTariff.${value.toLowerCase()}`)}
            </button>
          ))}
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setModal({ kind: 'create' })}
            className="bg-primary text-on-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 font-medium"
          >
            <Plus size={16} />
            {t('utilityTariff.addConfiguration')}
          </button>
        )}
      </div>

      <section className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <div className="flex shrink-0 flex-wrap items-end gap-3 p-3">
          <label className="border-app-border bg-surface text-app-muted flex min-w-56 flex-1 items-center gap-2 rounded-lg border px-3 py-2">
            <Search size={16} className="shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('utilityTariff.searchPlaceholder')}
              aria-label={t('utilityTariff.searchPlaceholder')}
              className="text-app min-w-0 flex-1 bg-transparent outline-none"
            />
          </label>
          <label className="text-app-muted grid min-w-40 gap-1">
            {t('utilityTariff.statusLabel')}
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
              className="border-app-border bg-surface text-app rounded-lg border px-3 py-2"
            >
              <option value="ALL">{t('utilityTariff.allStatuses')}</option>
              <option value="ACTIVE">{t('utilityTariff.status.ACTIVE')}</option>
              <option value="SCHEDULED">{t('utilityTariff.status.SCHEDULED')}</option>
              <option value="SUPERSEDED">{t('utilityTariff.status.SUPERSEDED')}</option>
            </select>
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-app-muted grid gap-1">
              {t('utilityTariff.filterFrom')}
              <input
                type="date"
                value={effectiveFrom}
                max={effectiveUntil || undefined}
                onChange={(event) => setEffectiveFrom(event.target.value)}
                className="border-app-border bg-surface text-app rounded-lg border px-3 py-2"
              />
            </label>
            <span className="text-app-muted pb-2">{t('utilityTariff.filterTo')}</span>
            <input
              type="date"
              value={effectiveUntil}
              min={effectiveFrom || undefined}
              onChange={(event) => setEffectiveUntil(event.target.value)}
              aria-label={t('utilityTariff.filterTo')}
              className="border-app-border bg-surface text-app rounded-lg border px-3 py-2"
            />
          </div>
        </div>
        <TariffListTable
          tariffs={filtered}
          loading={loading}
          locale={locale}
          onSelect={(tariff) => setModal({ kind: 'view', tariff })}
        />
      </section>

      {modal && (
        <TariffConfigModal
          key={modal.kind === 'view' ? modal.tariff.id : `create-${commodity}`}
          commodity={commodity}
          initial={modal.kind === 'view' ? modal.tariff : undefined}
          onClose={() => setModal(null)}
          onCreated={() => {
            setModal(null)
            setStatusFilter('ALL')
            setSearch('')
            setEffectiveFrom('')
            setEffectiveUntil('')
            void refresh()
          }}
        />
      )}
    </section>
  )
}
