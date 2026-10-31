import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Plus, Banknote, Trash2 } from 'lucide-react'
import {
  ConfirmDialog,
  DataTable,
  PermissionGate,
  StatCard,
  StatCardGrid,
} from '../../../common/components'
import {
  ManagementDialog,
  managementButton,
  managementInput,
  managementSecondary,
} from '../../../common/components/ManagementDialog'
import { useAppStore } from '../../../app/store'
import { getErrorMessage } from '../../../common/services/interceptor'
import { PERMISSIONS } from '../../../common/constants'
import type { DataTableColumn } from '../../../common/types'
import {
  roomTypeApi,
  type RoomType,
  type RoomTypeRequest,
  type PriceHistory,
  type PricePreview,
  type PriceRequest,
  type RoomTypeStatistics,
} from '../api/room-type.api'
import { useRoomTypes } from '../hooks/useRoomTypes'

const money = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value)

export function RoomTypesPage() {
  const { t } = useTranslation(),
    { notify } = useAppStore()
  const [keyword, setKeyword] = useState(''),
    [status, setStatus] = useState(''),
    [page, setPage] = useState(0)
  const { types, total, loading, reload } = useRoomTypes(keyword, status, page)
  const [form, setForm] = useState<RoomType | 'new' | null>(null),
    [pricing, setPricing] = useState<RoomType | null>(null)
  const [deleting, setDeleting] = useState<RoomType | null>(null),
    [busy, setBusy] = useState(false)
  const [history, setHistory] = useState<PriceHistory[]>([]),
    [historyPage, setHistoryPage] = useState(0),
    [historyTotal, setHistoryTotal] = useState(0)
  const [statistics, setStatistics] = useState<RoomTypeStatistics | null>(null)
  const loadHistory = useCallback(() => {
    void Promise.all([roomTypeApi.history(historyPage), roomTypeApi.statistics()])
      .then(([result, stats]) => {
        setHistory(result.content)
        setHistoryTotal(result.totalElements)
        setStatistics(stats)
      })
      .catch((error) => notify(t(getErrorMessage(error)), 'error'))
  }, [historyPage, notify, t])
  useEffect(loadHistory, [loadHistory])
  const updated = () => {
    reload()
    loadHistory()
  }
  const columns: DataTableColumn<RoomType>[] = [
    { key: 'code', header: t('roomTypes.code'), render: (row) => row.code },
    { key: 'name', header: t('roomTypes.name'), render: (row) => row.name },
    { key: 'capacity', header: t('roomTypes.capacity'), render: (row) => row.capacity },
    {
      key: 'bunk',
      header: t('roomTypes.bunk'),
      render: (row) => t(row.hasBunkBeds ? 'roomTypes.yes' : 'roomTypes.no'),
    },
    { key: 'price', header: t('roomTypes.price'), render: (row) => money(row.monthlyPrice) },
    { key: 'rooms', header: t('roomTypes.rooms'), render: (row) => row.roomCount },
    { key: 'status', header: t('roomTypes.status'), render: (row) => t(`roomTypes.${row.status}`) },
    {
      key: 'actions',
      header: t('dataTable.actions'),
      render: (row) => (
        <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
          <div className="flex gap-3">
            <button title={t('common.edit')} onClick={() => setForm(row)}>
              <Pencil size={16} />
            </button>
            <button title={t('roomTypes.adjust')} onClick={() => setPricing(row)}>
              <Banknote size={16} />
            </button>
            <button title={t('common.delete')} onClick={() => setDeleting(row)}>
              <Trash2 size={16} />
            </button>
          </div>
        </PermissionGate>
      ),
    },
  ]
  return (
    <div className="flex flex-col gap-5 p-5 text-app">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('roomTypes.title')}</h1>
          <p className="text-sm text-app-muted">{t('roomTypes.description')}</p>
        </div>
        <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
          <button
            className={`${managementButton} flex items-center gap-2`}
            onClick={() => setForm('new')}
          >
            <Plus size={16} />
            {t('roomTypes.add')}
          </button>
        </PermissionGate>
      </header>
      <StatCardGrid count={4}>
        <StatCard icon={Banknote} label={t('roomTypes.total')} value={statistics?.total ?? '—'} />
        <StatCard
          icon={Banknote}
          label={t('roomTypes.minPrice')}
          value={statistics?.minPrice != null ? money(statistics.minPrice) : '—'}
        />
        <StatCard
          icon={Banknote}
          label={t('roomTypes.maxPrice')}
          value={statistics?.maxPrice != null ? money(statistics.maxPrice) : '—'}
        />
        <StatCard
          icon={Banknote}
          label={t('roomTypes.SCHEDULED')}
          value={statistics?.pending ?? '—'}
        />
      </StatCardGrid>
      <div className="flex gap-3">
        <input
          className={managementInput}
          value={keyword}
          onChange={(event) => {
            setKeyword(event.target.value)
            setPage(0)
          }}
          placeholder={t('roomTypes.search')}
        />
        <select
          aria-label={t('roomTypes.status')}
          className={managementInput}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(0)
          }}
        >
          <option value="">{t('roomTypes.all')}</option>
          <option value="ACTIVE">{t('roomTypes.ACTIVE')}</option>
          <option value="INACTIVE">{t('roomTypes.INACTIVE')}</option>
        </select>
      </div>
      <div className="rounded-xl border border-app-border bg-surface">
        <DataTable
          rows={types}
          columns={columns}
          getRowKey={(row) => row.id}
          isLoading={loading}
          tableId="room-types"
          pagination={{
            currentPage: page + 1,
            pageSize: 100,
            totalItems: total,
            onPageChange: (next) => setPage(next - 1),
          }}
        />
      </div>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t('roomTypes.history')}</h2>
        <DataTable
          rows={history}
          getRowKey={(row) => row.id}
          tableId="room-price-history"
          columns={[
            { key: 'name', header: t('roomTypes.name'), render: (row) => row.roomTypeName },
            { key: 'old', header: t('roomTypes.oldPrice'), render: (row) => money(row.oldPrice) },
            { key: 'new', header: t('roomTypes.newPrice'), render: (row) => money(row.newPrice) },
            { key: 'date', header: t('roomTypes.effective'), render: (row) => row.effectiveFrom },
            {
              key: 'status',
              header: t('roomTypes.status'),
              render: (row) => t(`roomTypes.${row.status}`),
            },
            { key: 'reason', header: t('roomTypes.reason'), render: (row) => row.reason },
            {
              key: 'actions',
              header: t('dataTable.actions'),
              render: (row) =>
                row.status === 'SCHEDULED' && (
                  <PermissionGate permission={PERMISSIONS.FACILITY_MANAGE}>
                    <button
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true)
                        try {
                          await roomTypeApi.cancel(row.id)
                          updated()
                        } catch (error) {
                          notify(t(getErrorMessage(error)), 'error')
                        } finally {
                          setBusy(false)
                        }
                      }}
                    >
                      {t('common.cancel')}
                    </button>
                  </PermissionGate>
                ),
            },
          ]}
          pagination={{
            currentPage: historyPage + 1,
            pageSize: 20,
            totalItems: historyTotal,
            onPageChange: (next) => setHistoryPage(next - 1),
          }}
        />
      </section>
      {form && (
        <RoomTypeForm
          key={form === 'new' ? 'new' : form.id}
          initial={form === 'new' ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null)
            updated()
          }}
        />
      )}
      {pricing && (
        <PriceDialog
          type={pricing}
          onClose={() => setPricing(null)}
          onSaved={() => {
            setPricing(null)
            updated()
          }}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title={t('common.delete')}
        message={t('roomTypes.deleteConfirm')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        loading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return
          setBusy(true)
          try {
            await roomTypeApi.remove(deleting.id)
            setDeleting(null)
            updated()
          } catch (error) {
            notify(t(getErrorMessage(error)), 'error')
          } finally {
            setBusy(false)
          }
        }}
      />
    </div>
  )
}

function RoomTypeForm({
  initial,
  onClose,
  onSaved,
}: {
  initial: RoomType | null
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation(),
    { notify } = useAppStore(),
    [busy, setBusy] = useState(false)
  const [data, setData] = useState<RoomTypeRequest>(
    initial ?? {
      code: '',
      name: '',
      capacity: 6,
      hasBunkBeds: false,
      monthlyPrice: 0,
      description: '',
      status: 'ACTIVE',
    },
  )
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      if (initial) await roomTypeApi.update(initial.id, data)
      else await roomTypeApi.create(data)
      onSaved()
    } catch (error) {
      notify(t(getErrorMessage(error)), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <ManagementDialog
      title={t(initial ? 'roomTypes.edit' : 'roomTypes.add')}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => void submit(event)}>
        {(['code', 'name', 'capacity', 'monthlyPrice'] as const).map((field) => (
          <label key={field} className="space-y-1 text-sm">
            {t(`roomTypes.${field === 'monthlyPrice' ? 'price' : field}`)}
            <input
              className={managementInput}
              required
              maxLength={field === 'code' ? 30 : field === 'name' ? 100 : undefined}
              type={field === 'capacity' || field === 'monthlyPrice' ? 'number' : 'text'}
              min={field === 'capacity' ? 1 : 0}
              max={field === 'capacity' ? 100 : undefined}
              step={field === 'monthlyPrice' ? '0.01' : undefined}
              disabled={field === 'monthlyPrice' && !!initial}
              value={data[field]}
              onChange={(event) =>
                setData({
                  ...data,
                  [field]:
                    field === 'capacity' || field === 'monthlyPrice'
                      ? Number(event.target.value)
                      : event.target.value,
                })
              }
            />
          </label>
        ))}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={data.hasBunkBeds}
            onChange={(event) => setData({ ...data, hasBunkBeds: event.target.checked })}
          />
          {t('roomTypes.bunk')}
        </label>
        <label className="text-sm">
          {t('roomTypes.status')}
          <select
            className={managementInput}
            value={data.status}
            onChange={(event) =>
              setData({ ...data, status: event.target.value as RoomTypeRequest['status'] })
            }
          >
            <option value="ACTIVE">{t('roomTypes.ACTIVE')}</option>
            <option value="INACTIVE">{t('roomTypes.INACTIVE')}</option>
          </select>
        </label>
        <label className="text-sm sm:col-span-2">
          {t('roomTypes.notes')}
          <textarea
            className={managementInput}
            value={data.description ?? ''}
            onChange={(event) => setData({ ...data, description: event.target.value })}
          />
        </label>
        <div className="flex gap-2 sm:col-span-2">
          <button className={managementButton} disabled={busy}>
            {t('common.save')}
          </button>
          <button type="button" className={managementSecondary} disabled={busy} onClick={onClose}>
            {t('common.cancel')}
          </button>
        </div>
      </form>
    </ManagementDialog>
  )
}

function PriceDialog({
  type,
  onClose,
  onSaved,
}: {
  type: RoomType
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useTranslation(),
    { notify } = useAppStore(),
    [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<PricePreview | null>(null)
  const [data, setData] = useState<PriceRequest>({
    roomTypeId: type.id,
    newPrice: type.monthlyPrice,
    effectiveFrom: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(
      new Date(),
    ),
    reason: '',
  })
  const change = (next: PriceRequest) => {
    setData(next)
    setPreview(null)
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      if (preview) {
        await roomTypeApi.price(data)
        onSaved()
      } else setPreview(await roomTypeApi.preview(data))
    } catch (error) {
      notify(t(getErrorMessage(error)), 'error')
    } finally {
      setBusy(false)
    }
  }
  return (
    <ManagementDialog
      title={`${t('roomTypes.adjust')} · ${type.name}`}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <form className="space-y-4" onSubmit={(event) => void submit(event)}>
        <p>
          {t('roomTypes.oldPrice')}: {money(type.monthlyPrice)}
        </p>
        <label className="block text-sm">
          {t('roomTypes.newPrice')}
          <input
            className={managementInput}
            required
            min="0"
            step="0.01"
            type="number"
            value={data.newPrice}
            onChange={(event) => change({ ...data, newPrice: Number(event.target.value) })}
          />
        </label>
        <label className="block text-sm">
          {t('roomTypes.effective')}
          <input
            className={managementInput}
            required
            type="date"
            value={data.effectiveFrom}
            onChange={(event) => change({ ...data, effectiveFrom: event.target.value })}
          />
        </label>
        <label className="block text-sm">
          {t('roomTypes.reason')}
          <textarea
            className={managementInput}
            required
            value={data.reason}
            onChange={(event) => change({ ...data, reason: event.target.value })}
          />
        </label>
        {preview && (
          <div className="rounded-lg bg-warning/10 p-4">
            <p>{t('roomTypes.impact', preview)}</p>
            <p className="mt-2 text-sm">{t('roomTypes.snapshotNotice')}</p>
          </div>
        )}
        <button className={managementButton} disabled={busy}>
          {t(preview ? 'roomTypes.confirmPrice' : 'roomTypes.preview')}
        </button>
      </form>
    </ManagementDialog>
  )
}
