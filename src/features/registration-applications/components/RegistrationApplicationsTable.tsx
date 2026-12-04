import { QrCode, UserRoundCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable, createActionsColumn } from '../../../common/components'
import type {
  DataTableColumn,
  DataTableSort,
  RegistrationRepresentativeRow,
  RowAction,
} from '../../../common/types'
import { formatMonths, formatYmd } from '../../../common/utils/stayTerm'
export function RegistrationApplicationsTable({
  rows,
  total,
  page,
  size,
  loading,
  busy,
  canAssign,
  canCollect,
  onPage,
  onSize,
  sort,
  onSortChange,
  onAssign,
  onCollect,
}: {
  rows: RegistrationRepresentativeRow[]
  total: number
  page: number
  size: number
  loading: boolean
  busy: boolean
  canAssign: boolean
  /** Thu tiền đơn chờ thanh toán tại quầy. */
  canCollect: boolean
  onPage: (page: number) => void
  onSize: (size: number) => void
  sort: DataTableSort
  onSortChange: (sort: DataTableSort) => void
  onAssign: (row: RegistrationRepresentativeRow) => void
  onCollect: (row: RegistrationRepresentativeRow) => void
}) {
  const { t } = useTranslation()
  const assignAction = (r: RegistrationRepresentativeRow): RowAction => ({
    key: 'representative',
    label: t(
      r.representativeId === r.studentId
        ? 'registrationApplications.isRepresentative'
        : 'registrationApplications.chooseRepresentative',
    ),
    icon: UserRoundCheck,
    onClick: () => onAssign(r),
    disabled: busy || !r.currentResident || r.representativeId === r.studentId,
    disabledReason: t(
      !r.currentResident
        ? 'registrationApplications.onlyResidents'
        : 'registrationApplications.isRepresentative',
    ),
  })
  const collectAction = (r: RegistrationRepresentativeRow): RowAction => ({
    key: 'collect',
    label: t('registrationApplications.desk.collect'),
    icon: QrCode,
    onClick: () => onCollect(r),
    disabled: r.status !== 'pending_payment',
    disabledReason: t('registrationApplications.desk.notPending'),
  })
  const columns: DataTableColumn<RegistrationRepresentativeRow>[] = [
    {
      key: 'index',
      dataColumn: 'index',
      header: t('common.sequenceNumber'),
      render: (_, index) => (page - 1) * size + index + 1,
    },
    {
      key: 'studentCode',
      sortKey: 'studentCode',
      header: t('registrationApplications.studentCode'),
      render: (r) => r.studentCode || '—',
    },
    {
      key: 'studentName',
      sortKey: 'studentName',
      header: t('registrationApplications.studentName'),
      render: (r) => r.studentName,
      mobileRole: 'title',
    },
    {
      key: 'campaign',
      sortKey: 'campaign',
      header: t('registrationApplications.campaign'),
      render: (r) => [r.campaignCode, r.campaignName].filter(Boolean).join(' · ') || '—',
    },
    {
      key: 'stayTerm',
      sortKey: 'stayTerm',
      align: 'center',
      header: t('registrationApplications.stayTerm'),
      render: (r) =>
        r.stayStartDate && r.stayEndDate ? (
          <span>
            {formatYmd(r.stayStartDate)} – {formatYmd(r.stayEndDate)}
            <span className="text-app-muted block text-xs">
              {t('registrationApplications.billedMonths', {
                billed: formatMonths(r.billedMonths),
                total: formatMonths(r.totalMonths),
              })}
            </span>
          </span>
        ) : (
          '—'
        ),
    },
    { key: 'room', sortKey: 'room', header: t('roomUtility.room'), render: (r) => r.roomCode },
    {
      key: 'bed',
      sortKey: 'bed',
      header: t('registrationApplications.bed'),
      render: (r) => (
        <span className="flex flex-wrap items-center gap-1.5">
          {r.bedCode}
          {r.bedHandoverPending && (
            <span className="soft-danger status-badge">
              {t('registrationApplications.bedHandoverPending')}
            </span>
          )}
        </span>
      ),
    },
    {
      key: 'status',
      sortKey: 'status',
      dataColumn: 'status',
      header: t('roomUtility.status'),
      render: (r) => (
        <span
          className={`status-badge ${r.status === 'approved' ? 'soft-success' : r.status === 'cancelled' || r.status === 'expired' ? 'soft-danger' : 'soft-warning'}`}
        >
          {t(`registrationApplications.status.${r.status}`)}
        </span>
      ),
    },
    {
      key: 'representative',
      sortKey: 'representative',
      header: t('roomUtility.representative'),
      render: (r) => r.representativeName || t('registrationApplications.unassigned'),
    },
    {
      key: 'resident',
      sortKey: 'resident',
      header: t('registrationApplications.residency'),
      render: (r) =>
        t(
          r.currentResident
            ? 'registrationApplications.currentResident'
            : 'registrationApplications.notResident',
        ),
    },
    ...(canAssign || canCollect
      ? [
          createActionsColumn<RegistrationRepresentativeRow>({
            header: t('registrationApplications.actions'),
            getActions: (r) => [
              ...(canAssign ? [assignAction(r)] : []),
              ...(canCollect ? [collectAction(r)] : []),
            ],
          }),
        ]
      : []),
  ]
  return (
    <DataTable
      rows={rows}
      columns={columns}
      tableId="registration-applications.list"
      getRowKey={(r) => r.id}
      isLoading={loading}
      emptyContent={t('common.noData')}
      features={{ sorting: { enabled: true, mode: 'server', value: sort, onChange: onSortChange } }}
      pagination={{
        currentPage: page,
        pageSize: size,
        totalItems: total,
        onPageChange: onPage,
        onPageSizeChange: onSize,
        pageSizeOptions: [10, 20, 50, 100],
      }}
    />
  )
}
