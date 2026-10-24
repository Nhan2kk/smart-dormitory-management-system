import { BillingScheduleSettings } from '../../room-utilities/components/BillingScheduleSettings'
import { ExportButton } from '../../../common/components/ExportButton/ExportButton'
import { CalendarClock, Droplets, Info, Plus, ReceiptText, Zap } from 'lucide-react'
import {
  PageSkeleton,
  SearchDateRange,
  SearchSelect,
  SearchToolbar,
  Skeleton,
  SkeletonBanner,
  SkeletonPageHeader,
  SkeletonTablePanel,
} from '../../../common/components'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { PERMISSIONS } from '../../../common/constants'
import { getErrorMessage } from '../../../common/services/interceptor'
import type { UtilityCommodity, UtilityTariff } from '../../../common/types/utility-tariff.type'
import { hasPermission } from '../../../common/utils/permission'
import { utilityTariffApi } from '../api/utility-tariff.api'
import { TariffConfigModal } from '../components/TariffConfigModal'
import { TariffListTable } from '../components/TariffListTable'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'

type ModalState = { kind: 'create' } | { kind: 'view'; tariff: UtilityTariff } | null
type StatusFilter = 'ALL' | 'ACTIVE' | 'SCHEDULED' | 'SUPERSEDED'
type View = 'tariffs' | 'schedule'

export function UtilityTariffConfigPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const canManage = hasPermission(user, PERMISSIONS.UTILITY_TARIFF_MANAGE)
  // Hai màn hình: biểu giá và lịch chốt hóa đơn. Lưu trên URL để tải lại vẫn giữ đúng màn.
  const [searchParams, setSearchParams] = useSearchParams()
  const view: View = canManage && searchParams.get('view') === 'schedule' ? 'schedule' : 'tariffs'
  const changeView = (next: View) =>
    setSearchParams(next === 'schedule' ? { view: next } : {}, { replace: true })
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
  const displayDate = (value: string | null) =>
    value ? `${value.slice(8, 10)}/${value.slice(5, 7)}/${value.slice(0, 4)}` : ''
  const filtered = tariffs.filter((tariff) => {
    const query = search.trim().toLocaleLowerCase(i18n.language)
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

  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-3 text-[13px]">
        <SkeletonPageHeader title={t('utilityTariff.title')} actions={['w-28']} className="h-14" />
        {canManage && <Skeleton className="h-10 w-96 shrink-0 rounded-lg" />}
        <SkeletonBanner className="h-16" />
        <div className="flex shrink-0 items-end justify-between gap-3">
          <div className="border-app-border flex gap-4 border-b px-4 py-2.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-20" />
          </div>
          {canManage && <Skeleton className="h-9 w-40 rounded-lg" />}
        </div>
        <SkeletonTablePanel toolbar columns={7} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 text-[13px]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">{t('utilityTariff.title')}</h1>
        {view === 'tariffs' && (
          <ExportButton tableId="management-utility-tariffs" disabled={loading} />
        )}
      </header>

      {canManage && (
        <div
          className="border-app-border bg-surface inline-flex shrink-0 self-start rounded-lg border p-1"
          role="tablist"
          aria-label={t('utilityTariff.views.label')}
        >
          {(
            [
              ['tariffs', ReceiptText],
              ['schedule', CalendarClock],
            ] as const
          ).map(([value, Icon]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={view === value}
              onClick={() => changeView(value)}
              className={`inline-flex items-center gap-2 rounded-md px-4 py-2 font-medium transition-colors ${view === value ? 'bg-primary text-on-primary shadow-sm' : 'text-app-muted hover:text-app'}`}
            >
              <Icon size={16} aria-hidden="true" />
              {t(`utilityTariff.views.${value}`)}
            </button>
          ))}
        </div>
      )}

      {view === 'schedule' ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <BillingScheduleSettings />
        </div>
      ) : (
        <>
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
            <SearchToolbar<{ status: StatusFilter; effectiveFrom: string; effectiveUntil: string }>
              className="shrink-0 p-3"
              keyword={search}
              onSearch={setSearch}
              placeholder={t('utilityTariff.searchPlaceholder')}
              filters={{ status: statusFilter, effectiveFrom, effectiveUntil }}
              defaultFilters={{ status: 'ALL', effectiveFrom: '', effectiveUntil: '' }}
              onApply={(next) => {
                setStatusFilter(next.status)
                setEffectiveFrom(next.effectiveFrom)
                setEffectiveUntil(next.effectiveUntil)
              }}
              activeChips={[
                ...(statusFilter !== 'ALL'
                  ? [{ key: 'status' as const, label: t(`utilityTariff.status.${statusFilter}`) }]
                  : []),
                ...(effectiveFrom
                  ? [
                      {
                        key: 'effectiveFrom' as const,
                        label: `${t('utilityTariff.filterFrom')} ${displayDate(effectiveFrom)}`,
                      },
                    ]
                  : []),
                ...(effectiveUntil
                  ? [
                      {
                        key: 'effectiveUntil' as const,
                        label: `${t('utilityTariff.filterTo')} ${displayDate(effectiveUntil)}`,
                      },
                    ]
                  : []),
              ]}
              renderFields={(draft, setField) => (
                <>
                  <SearchSelect
                    label={t('utilityTariff.statusLabel')}
                    value={draft.status}
                    onChange={(value) => setField('status', value as StatusFilter)}
                    options={[
                      { value: 'ALL', label: t('utilityTariff.allStatuses') },
                      ...(['ACTIVE', 'SCHEDULED', 'SUPERSEDED'] as const).map((value) => ({
                        value,
                        label: t(`utilityTariff.status.${value}`),
                      })),
                    ]}
                  />
                  <SearchDateRange
                    label={t('searchToolbar.fields.effectiveRange')}
                    from={draft.effectiveFrom}
                    to={draft.effectiveUntil}
                    onFromChange={(value) => setField('effectiveFrom', value)}
                    onToChange={(value) => setField('effectiveUntil', value)}
                  />
                </>
              )}
            />
            <TariffListTable
              tariffs={filtered}
              loading={loading}
              locale={locale}
              onSelect={(tariff) => setModal({ kind: 'view', tariff })}
            />
          </section>
        </>
      )}

      {modal && (
        <TariffConfigModal
          key={modal.kind === 'view' ? modal.tariff.id : `create-${commodity}`}
          commodity={commodity}
          initial={modal.kind === 'view' ? modal.tariff : undefined}
          priceInUse={tariffs.some((x) => x.status === 'ACTIVE' || x.status === 'SUPERSEDED')}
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
