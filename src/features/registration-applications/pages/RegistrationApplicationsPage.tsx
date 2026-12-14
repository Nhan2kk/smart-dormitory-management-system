import {
  CircleCheckBig,
  CircleX,
  ClipboardList,
  Clock,
  Hourglass,
  House,
  UserPlus,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import {
  Button,
  ConfirmDialog,
  PageSkeleton,
  SearchSelect,
  SearchToolbar,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  StatCard,
  StatCardGrid,
  RefreshButton,
} from '../../../common/components'
import { PERMISSIONS } from '../../../common/constants'
import { hasPermission } from '../../../common/utils/permission'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import type {
  DataTableSort,
  RegistrationRecord,
  RegistrationRepresentativeOptions,
  RegistrationRepresentativeRow,
  RegistrationRepresentativeStats,
  StatCardTone,
} from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { registrationApplicationsApi } from '../api/registration-applications.api'
import { DeskPaymentDialog, type DeskPayment } from '../components/DeskPaymentDialog'
import { DeskRegistrationDialog } from '../components/DeskRegistrationDialog'
import { RegistrationApplicationsTable } from '../components/RegistrationApplicationsTable'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
/** Bộ lọc trống: mọi kỳ, đợt, tòa, phòng và trạng thái. */
const EMPTY_FILTERS = { stayTerm: '', campaign: '', building: '', room: '', status: '' }

/** Trạng thái đơn theo thứ tự xử lý (ô lọc). */
const STATUSES = [
  'pending_payment',
  'paid',
  'approved',
  'completed',
  'expired',
  'cancelled',
] as const

/** Thẻ thống kê: '' = tổng đơn; còn lại bấm vào để lọc theo trạng thái. */
const STAT_CARDS: { status: string; icon: LucideIcon; tone: StatCardTone }[] = [
  { status: '', icon: ClipboardList, tone: 'primary' },
  { status: 'pending_payment', icon: Clock, tone: 'orange' },
  { status: 'approved', icon: CircleCheckBig, tone: 'green' },
  { status: 'completed', icon: House, tone: 'blue' },
  { status: 'expired', icon: Hourglass, tone: 'violet' },
  { status: 'cancelled', icon: CircleX, tone: 'red' },
]

export function RegistrationApplicationsPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const canAssign = hasPermission(user, PERMISSIONS.REGISTRATION_PROCESS)
  const canRegister = hasPermission(user, PERMISSIONS.REGISTRATION_DESK)
  const [registering, setRegistering] = useState(false)
  const [payment, setPayment] = useState<DeskPayment | null>(null)
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [options, setOptions] = useState<RegistrationRepresentativeOptions>({
    campaigns: [],
    rooms: [],
    stayTerms: [],
    defaultStayTerm: null,
    defaultCampaign: null,
    buildings: [],
  })
  useEffect(() => {
    let active = true
    registrationApplicationsApi
      .options()
      .then((data) => {
        if (!active) return
        setOptions(data)
        // Mặc định xem đợt đang mở (không có thì đợt đã kết thúc gần nhất) cùng kỳ của đợt đó;
        // chưa có đợt nào thì xem kỳ đang diễn ra.
        const campaign = data.campaigns.find((item) => item.value === data.defaultCampaign)
        setFilters((current) => ({
          ...current,
          stayTerm: campaign?.stayTermId ?? data.defaultStayTerm ?? '',
          campaign: campaign?.value ?? '',
        }))
      })
      .catch((error) => {
        if (active) notify(localizeSystemText(getErrorMessage(error), t), 'error')
      })
      .finally(() => {
        if (active) setOptionsLoading(false)
      })
    return () => {
      active = false
    }
  }, [notify, t])
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [sort, setSort] = useState<DataTableSort>(null)
  const [rows, setRows] = useState<RegistrationRepresentativeRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const sequence = useRef(0)
  const [selection, setSelection] = useState<RegistrationRepresentativeRow | null>(null)
  const [stats, setStats] = useState<RegistrationRepresentativeStats | null>(null)
  const statsSequence = useRef(0)
  // Khóa ổn định cho thống kê: đổi lọc trạng thái (bấm thẻ) không tải lại thống kê.
  const statsKey = JSON.stringify([keyword, { ...filters, status: '' }])
  /** Số đơn theo trạng thái với cùng bộ lọc (bỏ lọc trạng thái) cho các thẻ thống kê. */
  const loadStats = useCallback(async () => {
    const id = ++statsSequence.current
    const [studentName, query] = JSON.parse(statsKey) as [string, typeof EMPTY_FILTERS]
    try {
      const result = await registrationApplicationsApi.stats({ studentName, ...query })
      if (id === statsSequence.current) setStats(result)
    } catch {
      if (id === statsSequence.current) setStats(null)
    }
  }, [statsKey])
  useEffect(() => {
    if (optionsLoading) return
    const timer = window.setTimeout(() => void loadStats(), 0)
    return () => window.clearTimeout(timer)
  }, [loadStats, optionsLoading])
  const refresh = async () => {
    await Promise.all([load(), loadStats()])
  }
  const load = useCallback(
    async (signal?: AbortSignal) => {
      const id = ++sequence.current
      setLoading(true)
      try {
        const result = await registrationApplicationsApi.search({
          page: page - 1,
          size,
          studentName: keyword,
          ...filters,
          ...sortQuery(sort),
        })
        if (id === sequence.current && !signal?.aborted) {
          setRows(result.content)
          setTotal(result.totalElements)
        }
      } catch (e) {
        if (id === sequence.current && !signal?.aborted) {
          setRows([])
          setTotal(0)
          notify(localizeSystemText(getErrorMessage(e), t), 'error')
        }
      } finally {
        if (id === sequence.current && !signal?.aborted) setLoading(false)
      }
    },
    [page, size, keyword, filters, sort, notify, t],
  )
  useEffect(() => {
    // Chờ biết kỳ mặc định rồi mới tải, tránh tải mọi kỳ rồi tải lại.
    if (optionsLoading) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => void load(controller.signal), 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [load, optionsLoading])
  const assign = async (row: RegistrationRepresentativeRow, confirmed: boolean) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      await registrationApplicationsApi.assign(row, confirmed)
      setSelection(null)
      notify(
        t('registrationApplications.assigned', { name: row.studentName, room: row.roomCode }),
        'success',
      )
      await refresh()
    } catch (e) {
      setSelection(null)
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
      await refresh()
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  /** Hiện đơn vừa tạo trong danh sách (lọc theo đợt của đơn) và mở QR để thu tiền. */
  const handleRegistered = (registration: RegistrationRecord) => {
    setRegistering(false)
    setKeyword('')
    setFilters({ ...EMPTY_FILTERS, campaign: registration.campaignId })
    setPage(1)
    setPayment({
      registrationId: registration.id,
      room: registration.roomCode,
      bed: registration.bedCode,
    })
    notify(t('registrationApplications.desk.registered'), 'success')
  }
  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const ready = useFirstLoad(loading)
  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-3 text-[13px]">
        <SkeletonPageHeader title={t('registrationApplications.title')} className="h-14" />
        <SkeletonStatCards count={STAT_CARDS.length} size="sm" />
        <SkeletonTablePanel toolbar columns={8} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 text-[13px]">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3">
        <h1 className="text-app text-[22px] font-semibold">
          {t('registrationApplications.title')}
        </h1>
        <div className="flex items-center gap-2">
          {canRegister && (
            <Button
              variant="sidebar"
              className="inline-flex items-center gap-2"
              onClick={() => setRegistering(true)}
            >
              <UserPlus size={16} />
              {t('registrationApplications.desk.title')}
            </Button>
          )}
          <RefreshButton onClick={() => void refresh()} loading={loading} />
        </div>
      </header>
      <StatCardGrid count={STAT_CARDS.length}>
        {STAT_CARDS.map((card) => (
          <StatCard
            key={card.status || 'total'}
            size="sm"
            icon={card.icon}
            tone={card.tone}
            label={t(
              card.status
                ? `registrationApplications.status.${card.status}`
                : 'registrationApplications.stats.total',
            )}
            value={
              stats
                ? (card.status ? (stats.byStatus[card.status] ?? 0) : stats.total).toLocaleString()
                : '—'
            }
            loading={!stats}
            active={filters.status === card.status}
            onClick={() => {
              setFilters((current) => ({
                ...current,
                status: current.status === card.status ? '' : card.status,
              }))
              setPage(1)
            }}
          />
        ))}
      </StatCardGrid>
      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <SearchToolbar<typeof EMPTY_FILTERS>
          inline
          className="border-app-border shrink-0 border-b p-3"
          keyword={keyword}
          onSearch={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          placeholder={t('registrationApplications.studentNamePlaceholder')}
          filters={filters}
          defaultFilters={EMPTY_FILTERS}
          onApply={(next) => {
            setFilters(next)
            setPage(1)
          }}
          activeChips={[
            ...(filters.stayTerm
              ? [
                  {
                    key: 'stayTerm' as const,
                    label:
                      t('registrationApplications.stayTerm') +
                      ': ' +
                      (options.stayTerms.find((item) => item.value === filters.stayTerm)?.label ||
                        '—'),
                  },
                ]
              : []),
            ...(filters.campaign
              ? [
                  {
                    key: 'campaign' as const,
                    label:
                      t('registrationApplications.campaign') +
                      ': ' +
                      (options.campaigns.find((item) => item.value === filters.campaign)?.label ||
                        '—'),
                  },
                ]
              : []),
            ...(filters.building
              ? [
                  {
                    key: 'building' as const,
                    label:
                      t('registrationApplications.building') +
                      ': ' +
                      (options.buildings.find((item) => item.value === filters.building)?.label ||
                        '—'),
                  },
                ]
              : []),
            ...(filters.status
              ? [
                  {
                    key: 'status' as const,
                    label:
                      t('registrationApplications.statusLabel') +
                      ': ' +
                      t(`registrationApplications.status.${filters.status}`),
                  },
                ]
              : []),
            ...(filters.room
              ? [
                  {
                    key: 'room' as const,
                    label:
                      t('roomUtility.room') +
                      ': ' +
                      (options.rooms.find((item) => item.value === filters.room)?.label || '—'),
                  },
                ]
              : []),
          ]}
          renderFields={(draft, setField) => (
            <>
              <SearchSelect
                label={t('registrationApplications.stayTerm')}
                value={draft.stayTerm}
                onChange={(value) => {
                  setField('stayTerm', value)
                  // Đợt đang chọn không thuộc kỳ mới thì bỏ chọn đợt.
                  const campaign = options.campaigns.find((item) => item.value === draft.campaign)
                  if (value && campaign && campaign.stayTermId !== value) setField('campaign', '')
                }}
                options={[
                  {
                    value: '',
                    label: t(
                      optionsLoading ? 'common.loading' : 'registrationApplications.allStayTerms',
                    ),
                  },
                  ...options.stayTerms,
                ]}
              />
              <SearchSelect
                label={t('registrationApplications.campaign')}
                value={draft.campaign}
                onChange={(value) => setField('campaign', value)}
                options={[
                  {
                    value: '',
                    label: t(
                      optionsLoading ? 'common.loading' : 'registrationApplications.allCampaigns',
                    ),
                  },
                  // Chọn kỳ trước thì chỉ hiện đợt của kỳ đó.
                  ...options.campaigns
                    .filter((item) => !draft.stayTerm || item.stayTermId === draft.stayTerm)
                    .map(({ value, label }) => ({ value, label })),
                ]}
              />
              <SearchSelect
                label={t('registrationApplications.statusLabel')}
                value={draft.status}
                onChange={(value) => setField('status', value)}
                options={[
                  { value: '', label: t('registrationApplications.allStatuses') },
                  ...STATUSES.map((value) => ({
                    value,
                    label: t(`registrationApplications.status.${value}`),
                  })),
                ]}
              />
              <SearchSelect
                label={t('registrationApplications.building')}
                value={draft.building}
                onChange={(value) => setField('building', value)}
                options={[
                  {
                    value: '',
                    label: t(
                      optionsLoading ? 'common.loading' : 'registrationApplications.allBuildings',
                    ),
                  },
                  ...options.buildings,
                ]}
              />
              <SearchSelect
                label={t('roomUtility.room')}
                value={draft.room}
                onChange={(value) => setField('room', value)}
                options={[
                  {
                    value: '',
                    label: t(
                      optionsLoading ? 'common.loading' : 'registrationApplications.allRooms',
                    ),
                  },
                  ...options.rooms,
                ]}
              />
            </>
          )}
        />
        <RegistrationApplicationsTable
          rows={rows}
          total={total}
          page={page}
          size={size}
          loading={loading}
          busy={busy}
          canAssign={canAssign}
          canCollect={canRegister}
          onPage={setPage}
          onSize={(next) => {
            setSize(next)
            setPage(1)
          }}
          sort={sort}
          onSortChange={(next) => {
            setSort(next)
            setPage(1)
          }}
          onAssign={(row) => {
            if (row.representativeId) setSelection(row)
            else void assign(row, false)
          }}
          onCollect={(row) =>
            setPayment({ registrationId: row.id, room: row.roomCode, bed: row.bedCode })
          }
        />
      </div>
      {registering && (
        <DeskRegistrationDialog
          onClose={() => setRegistering(false)}
          onRegistered={handleRegistered}
        />
      )}
      {payment && (
        <DeskPaymentDialog
          payment={payment}
          onClose={() => setPayment(null)}
          onPaid={() => void refresh()}
        />
      )}
      <ConfirmDialog
        open={!!selection}
        title={t('registrationApplications.confirmTitle')}
        message={t('registrationApplications.confirmMessage', {
          name: selection?.studentName,
          room: selection?.roomCode,
          previous: selection?.representativeName || '—',
        })}
        confirmLabel={t('common.confirm')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onConfirm={() => {
          if (selection) void assign(selection, true)
        }}
        onCancel={() => {
          if (!busy) setSelection(null)
        }}
      />
    </section>
  )
}
