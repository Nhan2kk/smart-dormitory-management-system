import { Eye } from 'lucide-react'
import { DataTable } from '../../../common/components'
import type { DataTableColumn, UtilityTariff } from '../../../common/types'
import { useTranslation } from 'react-i18next'

type Props = {
  tariffs: UtilityTariff[]
  loading: boolean
  locale: string
  onSelect: (tariff: UtilityTariff) => void
}

export function TariffListTable({ tariffs, loading, locale, onSelect }: Props) {
  const { t } = useTranslation()
  const date = (value: string | null, endExclusive = false) =>
    value
      ? new Intl.DateTimeFormat(locale, {
          timeZone: 'Asia/Ho_Chi_Minh',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }).format(
          new Date(new Date(`${value}T12:00:00+07:00`).getTime() - (endExclusive ? 86_400_000 : 0)),
        )
      : '—'
  const columns: DataTableColumn<UtilityTariff>[] = [
    {
      key: 'index',
      header: t('common.sequenceNumber'),
      dataColumn: 'index',
      width: 64,
      align: 'center',
      pinned: 'left',
      pinnable: false,
      resizable: false,
      sortable: false,
      showColumnMenu: false,
      render: (_tariff, index) => index + 1,
    },
    {
      key: 'effectiveFrom',
      header: t('utilityTariff.table.effectiveFrom'),
      minWidth: 150,
      pinned: 'left',
      sortValue: (tariff) => tariff.effectiveFrom,
      mobileRole: 'title',
      render: (tariff) => date(tariff.effectiveFrom),
    },
    {
      key: 'effectiveTo',
      header: t('utilityTariff.table.effectiveTo'),
      minWidth: 150,
      sortValue: (tariff) => tariff.effectiveTo,
      mobileOrder: 1,
      render: (tariff) => date(tariff.effectiveTo, true),
    },
    {
      key: 'mode',
      header: t('utilityTariff.table.mode'),
      minWidth: 130,
      sortValue: (tariff) => tariff.pricingMode,
      mobileOrder: 2,
      render: (tariff) =>
        t(`utilityTariff.${tariff.pricingMode === 'PROGRESSIVE' ? 'progressive' : 'flat'}`),
    },
    {
      key: 'tierCount',
      header: t('utilityTariff.table.tierCount'),
      minWidth: 90,
      align: 'center',
      sortValue: (tariff) => tariff.tiers.length,
      mobileOrder: 3,
      render: (tariff) => tariff.tiers.length,
    },
    {
      key: 'status',
      header: t('utilityTariff.table.status'),
      dataColumn: 'status',
      minWidth: 145,
      align: 'center',
      sortValue: (tariff) => tariff.status,
      mobileOrder: 4,
      render: (tariff) => (
        <span
          className={`status-badge whitespace-nowrap ${tariff.status === 'ACTIVE' ? 'soft-success' : tariff.status === 'SCHEDULED' ? 'soft-warning' : 'soft-secondary'}`}
        >
          {t(`utilityTariff.status.${tariff.status}`)}
        </span>
      ),
    },
    {
      key: 'createdBy',
      header: t('utilityTariff.table.createdBy'),
      minWidth: 160,
      sortValue: (tariff) => tariff.createdBy,
      mobileOrder: 5,
      render: (tariff) => tariff.createdBy || '—',
    },
    {
      key: 'createdAt',
      header: t('utilityTariff.table.createdAt'),
      minWidth: 140,
      sortValue: (tariff) => tariff.createdAt,
      mobileOrder: 6,
      render: (tariff) =>
        tariff.createdAt
          ? new Intl.DateTimeFormat(locale, {
              timeZone: 'Asia/Ho_Chi_Minh',
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            }).format(new Date(tariff.createdAt))
          : '—',
    },
    {
      key: 'actions',
      dataColumn: 'actions',
      header: t('utilityTariff.table.actions'),
      width: 90,
      align: 'center',
      pinnable: false,
      resizable: false,
      sortable: false,
      showColumnMenu: false,
      mobileOrder: 7,
      render: (tariff) => (
        <button
          type="button"
          onClick={() => onSelect(tariff)}
          aria-label={t('utilityTariff.viewConfiguration')}
          title={t('utilityTariff.viewConfiguration')}
          className="text-primary rounded-lg p-2 hover:bg-secondary/10"
        >
          <Eye size={17} />
        </button>
      ),
    },
  ]

  return (
    <DataTable
      rows={tariffs}
      columns={columns}
      getRowKey={(tariff) => tariff.id}
      isLoading={loading}
      emptyContent={t('utilityTariff.empty')}
      pagination={{}}
      minWidth={1200}
      tableId="management-utility-tariffs"
      layoutPersistence={{ mode: 'local', scopeKey: 'management' }}
      features={{
        pinning: { enabled: true },
        resizing: { enabled: true },
        sorting: { enabled: true, mode: 'client' },
      }}
      className="min-h-0"
    />
  )
}
