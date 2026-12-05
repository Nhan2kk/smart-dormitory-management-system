import { Ban, CalendarX2, Eye, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { createActionsColumn, DataTable } from '../../../common/components'
import type { DataTableColumn, DataTableSort, RegistrationCampaign } from '../../../common/types'
import { CAMPAIGN_STATUS_CLASS } from '../constants'
import { formatMonths, formatYmd } from '../../../common/utils/stayTerm'

type RegistrationCampaignTableProps = {
  campaigns: RegistrationCampaign[]
  loading: boolean
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
  locale: string
  formatDateTime: (value: string) => string
  onView: (campaign: RegistrationCampaign) => void
  onEdit: (campaign: RegistrationCampaign) => void
  onChangeState: (campaign: RegistrationCampaign, action: 'close' | 'cancel') => void
}

export function RegistrationCampaignTable({
  campaigns,
  loading,
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  sort,
  onSortChange,
  locale,
  formatDateTime,
  onView,
  onEdit,
  onChangeState,
}: RegistrationCampaignTableProps) {
  const { t } = useTranslation()

  const columns: DataTableColumn<RegistrationCampaign>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('registrationCampaign.table.index'),
      align: 'center',
      cellClassName: 'text-app-muted',
      render: (_item, index) => (page - 1) * pageSize + index + 1,
    },
    {
      key: 'code',
      sortKey: 'code',
      header: t('registrationCampaign.table.code'),
      width: 130,
      mobileRole: 'subtitle',
      cellClassName: 'text-app font-semibold',
      render: (item) => item.code,
    },
    {
      key: 'name',
      sortKey: 'name',
      header: t('registrationCampaign.table.name'),
      width: 240,
      mobileRole: 'title',
      render: (item) => item.name,
    },
    {
      key: 'registrationTime',
      sortKey: 'registrationTime',
      header: t('registrationCampaign.table.registrationTime'),
      align: 'center',
      width: 300,
      render: (item) =>
        `${formatDateTime(item.registrationStart)} – ${formatDateTime(item.registrationEnd)}`,
    },
    {
      key: 'stayTerm',
      sortKey: 'stayTerm',
      header: t('registrationCampaign.table.stayTerm'),
      align: 'center',
      width: 230,
      render: (item) =>
        item.stayStartDate && item.stayEndDate ? (
          <span>
            {item.stayTermName && (
              <span className="text-app block text-xs font-semibold">{item.stayTermName}</span>
            )}
            {formatYmd(item.stayStartDate)} – {formatYmd(item.stayEndDate)}
            <span className="text-app-muted block text-xs">
              {t('registrationCampaign.stayTerm.months', {
                count: formatMonths(item.stayMonths, locale),
              })}
              {item.stayStatus
                ? ` · ${t(`registrationCampaign.stayTerm.status.${item.stayStatus}`)}`
                : ''}
            </span>
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'quota',
      sortKey: 'quota',
      header: t('registrationCampaign.table.quota'),
      align: 'center',
      width: 100,
      render: (item) => item.quota.toLocaleString(locale),
    },
    {
      key: 'registered',
      sortKey: 'registered',
      header: t('registrationCampaign.table.registered'),
      align: 'center',
      width: 110,
      render: (item) => item.registered.toLocaleString(locale),
    },
    {
      key: 'status',
      sortKey: 'status',
      dataColumn: 'status',
      header: t('registrationCampaign.table.status'),
      align: 'center',
      width: 130,
      render: (item) => (
        <span className={`${CAMPAIGN_STATUS_CLASS[item.status]} status-badge`}>
          {t(`registrationCampaign.status.${item.status}`)}
        </span>
      ),
    },
    createActionsColumn<RegistrationCampaign>({
      header: t('registrationCampaign.table.actions'),
      getActions: (item) => [
        { key: 'view', label: t('common.view'), icon: Eye, onClick: () => onView(item) },
        {
          key: 'edit',
          label: t('common.edit'),
          icon: Pencil,
          hidden: (item.status !== 'upcoming' && item.status !== 'open') || item.hasRegistrations,
          onClick: () => onEdit(item),
        },
        {
          key: 'close',
          label: t('registrationCampaign.actions.close'),
          icon: CalendarX2,
          hidden: item.status !== 'open',
          onClick: () => onChangeState(item, 'close'),
        },
        {
          key: 'cancel',
          label: t('registrationCampaign.actions.cancel'),
          icon: Ban,
          tone: 'danger',
          hidden: item.hasRegistrations || item.status === 'cancelled',
          onClick: () => onChangeState(item, 'cancel'),
        },
      ],
    }),
  ]

  return (
    <DataTable
      tableId="registration-campaigns.list"
      rows={campaigns}
      columns={columns}
      getRowKey={(item) => item.id}
      isLoading={loading}
      emptyContent={t('registrationCampaign.empty')}
      onRowClick={onView}
      features={{ sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange } }}
      pagination={{
        currentPage: page,
        pageSize,
        totalItems,
        onPageChange,
        onPageSizeChange,
        pageSizeOptions: [10, 20, 50, 100],
      }}
    />
  )
}
