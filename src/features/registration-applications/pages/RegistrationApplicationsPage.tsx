import { UserPlus } from 'lucide-react'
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
  SkeletonTablePanel,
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
} from '../../../common/types'
import { sortQuery } from '../../../common/utils/search-body'
import { registrationApplicationsApi } from '../api/registration-applications.api'
import { DeskPaymentDialog, type DeskPayment } from '../components/DeskPaymentDialog'
import { DeskRegistrationDialog } from '../components/DeskRegistrationDialog'
import { RegistrationApplicationsTable } from '../components/RegistrationApplicationsTable'
import { useFirstLoad } from '../../../common/hooks/useFirstLoad'
export function RegistrationApplicationsPage() {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const canAssign = hasPermission(user, PERMISSIONS.REGISTRATION_PROCESS)
  const canRegister = hasPermission(user, PERMISSIONS.REGISTRATION_DESK)
  const [registering, setRegistering] = useState(false)
  const [payment, setPayment] = useState<DeskPayment | null>(null)
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [options, setOptions] = useState<RegistrationRepresentativeOptions>({
    campaigns: [],
    rooms: [],
  })
  useEffect(() => {
    let active = true
    registrationApplicationsApi
      .options()
      .then((data) => {
        if (active) setOptions(data)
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
  const [filters, setFilters] = useState({ campaign: '', room: '' })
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
    const controller = new AbortController()
    const timer = window.setTimeout(() => void load(controller.signal), 0)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [load])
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
      await load()
    } catch (e) {
      setSelection(null)
      notify(localizeSystemText(getErrorMessage(e), t), 'error')
      await load()
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  /** Hiện đơn vừa tạo trong danh sách (lọc theo đợt của đơn) và mở QR để thu tiền. */
  const handleRegistered = (registration: RegistrationRecord) => {
    setRegistering(false)
    setKeyword('')
    setFilters({ campaign: registration.campaignId, room: '' })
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
          <RefreshButton onClick={() => void load()} loading={loading} />
        </div>
      </header>
      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <SearchToolbar<{ campaign: string; room: string }>
          inline
          className="border-app-border shrink-0 border-b p-3"
          keyword={keyword}
          onSearch={(value) => {
            setKeyword(value)
            setPage(1)
          }}
          placeholder={t('registrationApplications.studentNamePlaceholder')}
          filters={filters}
          defaultFilters={{ campaign: '', room: '' }}
          onApply={(next) => {
            setFilters(next)
            setPage(1)
          }}
          activeChips={[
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
                  ...options.campaigns,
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
          onPaid={() => void load()}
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
