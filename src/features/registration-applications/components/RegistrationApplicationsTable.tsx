import { QrCode, UserRoundCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { DataTable, createActionsColumn } from '../../../common/components'
import type {
  DataTableColumn,
  DataTableSort,
  RegistrationRepresentativeRow,
  RowAction,
} from '../../../common/types'
import { formatYmd } from '../../../common/utils/stayTerm'

/** Màu trạng thái đơn: mỗi trạng thái một màu để phân biệt nhanh. */
const STATUS_CLASS: Record<string, string> = {
  pending_payment: 'soft-warning',
  paid: 'soft-primary',
  approved: 'soft-success',
  completed: 'soft-secondary',
  expired: 'soft-accent',
  cancelled: 'soft-danger',
}

/** Mã in đậm màu hệ thống ở trên, tên ở dưới. */
function CodeName({ code, name }: { code?: string | null; name?: string | null }) {
  if (!code && !name) return <>—</>
  return (
    <span className="flex flex-col">
      {code && <span className="text-primary font-semibold">{code}</span>}
      {name && <span className="text-app">{name}</span>}
    </span>
  )
}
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
      key: 'student',
      sortKey: 'studentCode',
      width: 170,
      grow: false,
      header: t('registrationApplications.student'),
      render: (r) => <CodeName code={r.studentCode} name={r.studentName} />,
      mobileRole: 'title',
    },
    {
      key: 'campaign',
      sortKey: 'campaign',
      width: 250,
      grow: false,
      header: t('registrationApplications.campaign'),
      render: (r) => <CodeName code={r.campaignCode} name={r.campaignName} />,
    },
    {
      key: 'stayTerm',
      sortKey: 'stayTerm',
      width: 210,
      align: 'center',
      header: t('registrationApplications.stayTerm'),
      render: (r) =>
        r.stayStartDate && r.stayEndDate ? (
          <span>
            {r.stayTermName && <span className="block font-semibold">{r.stayTermName}</span>}
            {formatYmd(r.stayStartDate)} – {formatYmd(r.stayEndDate)}
          </span>
        ) : (
          '—'
        ),
    },
    {
      key: 'room',
      sortKey: 'room',
      width: 90,
      grow: false,
      // Cột mã ngắn: bỏ menu ba chấm để cột vừa khít mã (vẫn sắp xếp được).
      showColumnMenu: false,
      align: 'center',
      header: t('roomUtility.room'),
      render: (r) => r.roomCode,
    },
    {
      key: 'bed',
      sortKey: 'bed',
      width: 90,
      grow: false,
      // Cột mã ngắn: bỏ menu ba chấm để cột vừa khít mã (vẫn sắp xếp được).
      showColumnMenu: false,
      align: 'center',
      header: t('registrationApplications.bed'),
      render: (r) => (
        <span className="flex flex-wrap items-center justify-center gap-1.5">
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
      minWidth: 170,
      dataColumn: 'status',
      align: 'center',
      header: t('roomUtility.status'),
      render: (r) => (
        <span className={`status-badge ${STATUS_CLASS[r.status] ?? 'soft-warning'}`}>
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
