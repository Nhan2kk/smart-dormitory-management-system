import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  DoorOpen,
  Eye,
  FileText,
  Image,
  Inbox,
  MoreHorizontal,
  Plus,
  Search,
  ThumbsDown,
  ThumbsUp,
  Upload,
  Wallet,
  Wrench,
  X,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../../app/store'
import {
  Button,
  CurrentLocationFields,
  DescriptionField,
  Pagination,
  PaymentModal,
  RoomTransferFields,
  SelectField,
} from '../../../common/components'
import { EMPTY_ROOM_TRANSFER_DRAFT } from '../../../common/constants'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  Bill,
  RoomCheckoutRequest,
  RoomTransferPlace,
  RoomTransferRequest,
  StudentRequestDraft,
  StudentRequestKind,
  StudentRequestStatus,
  SupportMaintenanceRequest,
  UpdateRoomTransferDraft,
} from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import { billApi } from '../../bills/api/bill.api'
import { MOCK_STUDENT_PAYMENT_ACCOUNT } from '../../../mocks/student-debts.mock'
import { residencyRecordApi } from '../../records/api/residency-record.api'
import { roomCheckoutRequestApi } from '../../room-checkout-requests/api/room-checkout-request.api'
import { roomTransferRequestApi } from '../../room-transfer-requests/api/room-transfer-request.api'
import { supportMaintenanceRequestApi } from '../../support-maintenance-requests/api/support-maintenance-request.api'
import { useMyRequests } from '../hooks/useMyRequests'

const EMPTY_LOCATION: RoomTransferPlace = { building: '—', room: '—', bed: '—' }
const STATUS_CLASS: Record<StudentRequestStatus, string> = {
  pending: 'soft-warning',
  approved: 'soft-success',
  rejected: 'soft-danger',
}
const KIND_STYLE: Record<StudentRequestKind, { icon: typeof Wrench; tone: string }> = {
  roomTransfer: { icon: ArrowLeftRight, tone: 'soft-accent' },
  roomCheckout: { icon: DoorOpen, tone: 'soft-danger' },
  supportMaintenance: { icon: Wrench, tone: 'soft-warning' },
}
const EMPTY_DRAFT: StudentRequestDraft = {
  kind: 'roomTransfer',
  ...EMPTY_ROOM_TRANSFER_DRAFT,
  checkoutDate: '',
  issueType: 'electrical',
  issueLocation: 'room',
  priority: 'medium',
  title: '',
  description: '',
  attachmentIds: [],
}

export function StudentRequestsPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { requests, reload } = useMyRequests()
  const [currentLocation, setCurrentLocation] = useState<RoomTransferPlace>(EMPTY_LOCATION)
  const [activeKind, setActiveKind] = useState<'all' | StudentRequestKind>('all')
  const [keyword, setKeyword] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [createOpen, setCreateOpen] = useState(false)
  const [formKind, setFormKind] = useState<StudentRequestKind | null>(null)
  const [draft, setDraft] = useState<StudentRequestDraft>(EMPTY_DRAFT)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [detailRequest, setDetailRequest] = useState<{
    kind: StudentRequestKind
    id: string
  } | null>(null)
  const [detailData, setDetailData] = useState<
    RoomTransferRequest | RoomCheckoutRequest | SupportMaintenanceRequest | null
  >(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [payingBill, setPayingBill] = useState<Bill | null>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const openDetail = (kind: StudentRequestKind, id: string) => {
    setDetailRequest({ kind, id })
  }

  const loadDetail = async (kind: StudentRequestKind, id: string) => {
    setIsDetailLoading(true)
    try {
      if (kind === 'roomTransfer') setDetailData(await roomTransferRequestApi.getById(id))
      else if (kind === 'roomCheckout') setDetailData(await roomCheckoutRequestApi.getById(id))
      else setDetailData(await supportMaintenanceRequestApi.getById(id))
    } catch (e) {
      notify(getErrorMessage(e), 'error')
      setDetailRequest(null)
    } finally {
      setIsDetailLoading(false)
    }
  }

  useEffect(() => {
    if (!detailRequest) {
      setDetailData(null)
      return
    }
    void loadDetail(detailRequest.kind, detailRequest.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailRequest])

  const handleConfirmRepair = async (result: 'done' | 'not_done') => {
    if (!detailRequest || detailRequest.kind !== 'supportMaintenance') return
    try {
      await supportMaintenanceRequestApi.confirm(detailRequest.id, { result })
      await loadDetail(detailRequest.kind, detailRequest.id)
      await reload()
      notify(t('studentRequests.detail.confirmSuccess'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    }
  }

  const [billRefreshToken, setBillRefreshToken] = useState(0)

  const handlePayBill = async () => {
    if (!payingBill || !detailRequest) return
    try {
      await billApi.pay(payingBill.id, 'bank_transfer')
      setPayingBill(null)
      await loadDetail(detailRequest.kind, detailRequest.id)
      setBillRefreshToken((value) => value + 1)
      notify(t('bills.messages.paid'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    }
  }

  useEffect(() => {
    residencyRecordApi
      .getMine()
      .then((record) => {
        if (!record) return
        setCurrentLocation({
          building: record.buildingName ?? '—',
          room: record.roomCode ?? '—',
          bed: record.bedCode ?? '—',
        })
      })
      .catch(() => {})
  }, [])

  const totals = useMemo(
    () => ({
      total: requests.length,
      pending: requests.filter((item) => item.status === 'pending').length,
      approved: requests.filter((item) => item.status === 'approved').length,
      rejected: requests.filter((item) => item.status === 'rejected').length,
    }),
    [requests],
  )
  const kindCount = (kind: StudentRequestKind) =>
    requests.filter((item) => item.kind === kind).length
  const filtered = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase(locale)
    return requests.filter((item) => {
      const submittedDate = item.submittedAt.slice(0, 10)
      return (
        (activeKind === 'all' || item.kind === activeKind) &&
        (!search ||
          item.id.toLocaleLowerCase(locale).includes(search) ||
          item.summary.toLocaleLowerCase(locale).includes(search)) &&
        (!fromDate || submittedDate >= fromDate) &&
        (!toDate || submittedDate <= toDate)
      )
    })
  }, [activeKind, fromDate, keyword, locale, requests, toDate])
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)))
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const openCreate = () => {
    setFormKind(null)
    setDraft(EMPTY_DRAFT)
    setCreateOpen(true)
  }
  const selectKind = (kind: StudentRequestKind) => {
    setFormKind(kind)
    setDraft({ ...EMPTY_DRAFT, kind })
  }
  const submitRequest = async (event: FormEvent) => {
    event.preventDefault()
    if (!formKind) return
    if (
      formKind === 'roomTransfer' &&
      (!draft.desiredRoomId || !draft.desiredBedId || !draft.description.trim())
    ) {
      notify(t('studentRequests.messages.required'), 'warning')
      return
    }
    if (formKind === 'roomCheckout' && (!draft.checkoutDate || !draft.description.trim())) {
      notify(t('studentRequests.messages.required'), 'warning')
      return
    }
    if (formKind === 'supportMaintenance' && (!draft.title.trim() || !draft.description.trim())) {
      notify(t('studentRequests.messages.required'), 'warning')
      return
    }
    setIsSubmitting(true)
    try {
      if (formKind === 'roomTransfer') {
        await roomTransferRequestApi.create({
          desiredBuildingId: draft.desiredBuildingId,
          desiredFloorId: draft.desiredFloorId || undefined,
          desiredRoomId: draft.desiredRoomId,
          desiredBedId: draft.desiredBedId,
          reason: draft.description,
          attachmentIds: draft.attachmentIds,
        })
      } else if (formKind === 'roomCheckout') {
        await roomCheckoutRequestApi.create({
          expectedCheckoutDate: draft.checkoutDate,
          reason: draft.description,
          attachmentIds: draft.attachmentIds,
        })
      } else {
        await supportMaintenanceRequestApi.create({
          issueType: draft.issueType,
          issueLocation: draft.issueLocation,
          priority: draft.priority,
          title: draft.title,
          description: draft.description,
          attachmentIds: draft.attachmentIds,
        })
      }
      await reload()
      setPage(1)
      setActiveKind('all')
      setCreateOpen(false)
      notify(t('studentRequests.messages.created'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }
  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  const statCards = [
    { key: 'total', icon: Inbox, value: totals.total, tone: 'soft-primary' },
    { key: 'pending', icon: Clock3, value: totals.pending, tone: 'soft-warning' },
    { key: 'approved', icon: CheckCircle2, value: totals.approved, tone: 'soft-success' },
    { key: 'rejected', icon: XCircle, value: totals.rejected, tone: 'soft-danger' },
  ] as const
  const tabs: Array<{ key: 'all' | StudentRequestKind; count: number }> = [
    { key: 'all', count: requests.length },
    { key: 'roomTransfer', count: kindCount('roomTransfer') },
    { key: 'roomCheckout', count: kindCount('roomCheckout') },
    { key: 'supportMaintenance', count: kindCount('supportMaintenance') },
  ]

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex shrink-0 items-start justify-between gap-3">
        <div>
          <h1 className="text-app text-[22px] font-semibold">{t('studentRequests.title')}</h1>
        </div>
        <Button onClick={openCreate}>
          <span className="flex items-center gap-2">
            <Plus size={16} /> {t('studentRequests.create')}
          </span>
        </Button>
      </header>

      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map(({ key, icon: Icon, value, tone }) => (
          <article
            key={key}
            className="border-app-border bg-surface flex items-center gap-3 rounded-xl border p-3"
          >
            <span className={`${tone} grid h-10 w-10 place-items-center rounded-full`}>
              <Icon size={19} />
            </span>
            <div>
              <p className="text-app-muted">{t(`studentRequests.stats.${key}`)}</p>
              <p className="text-app text-[22px] font-semibold">{value}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <div className="border-app-border shrink-0 space-y-2 border-b p-3">
          <label className="focus-group border-app-border bg-surface-muted flex items-center rounded-lg border px-3">
            <Search className="text-app-muted" size={16} />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(1)
              }}
              placeholder={t('studentRequests.search')}
              className="text-app min-w-0 flex-1 bg-transparent px-2 py-2 outline-none"
            />
          </label>
          <div className="flex flex-col justify-between gap-2 md:flex-row">
            <div className="app-scrollbar flex gap-2 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveKind(tab.key)
                    setPage(1)
                  }}
                  className={`shrink-0 rounded-lg border px-3 py-2 font-semibold ${activeKind === tab.key ? 'border-primary bg-primary text-on-primary' : 'border-app-border text-app-muted interactive-muted'}`}
                >
                  {t(`studentRequests.tabs.${tab.key}`)} ({tab.count})
                </button>
              ))}
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-2">
              <DateField
                value={fromDate}
                onChange={(value) => {
                  setFromDate(value)
                  setPage(1)
                }}
                label={t('studentRequests.fromDate')}
              />
              <DateField
                value={toDate}
                onChange={(value) => {
                  setToDate(value)
                  setPage(1)
                }}
                label={t('studentRequests.toDate')}
              />
            </div>
          </div>
        </div>

        <div className="app-scrollbar min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="table-head text-app-muted sticky top-0 z-10">
              <tr>
                {['index', 'id', 'kind', 'summary', 'submittedAt', 'status', 'actions'].map(
                  (key) => (
                    <th key={key} className="px-3 py-2.5 font-semibold">
                      {t(`studentRequests.table.${key}`)}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {pageItems.map((request, index) => {
                const kind = KIND_STYLE[request.kind]
                const KindIcon = kind.icon
                return (
                  <tr key={request.id} className="border-app-border border-t">
                    <td data-column="index" className="text-app-muted px-3 py-3">
                      {(safePage - 1) * pageSize + index + 1}
                    </td>
                    <td className="text-app px-3 py-3 font-semibold">{request.id}</td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-2">
                        <span
                          className={`${kind.tone} grid h-8 w-8 place-items-center rounded-full`}
                        >
                          <KindIcon size={15} />
                        </span>
                        <span className="text-app font-medium">
                          {t(`studentRequests.kind.${request.kind}`)}
                        </span>
                      </span>
                    </td>
                    <td className="text-app max-w-80 px-3 py-3">{request.summary}</td>
                    <td className="text-app px-3 py-3">{formatDate(request.submittedAt)}</td>
                    <td data-column="status" className="px-3 py-3">
                      <span className={`${STATUS_CLASS[request.status]} status-badge`}>
                        {t(`studentRequests.status.${request.status}`)}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openDetail(request.kind, request.id)}
                          className="text-primary interactive-muted flex items-center gap-1 rounded-lg px-2 py-1 font-semibold"
                        >
                          <Eye size={15} /> {t('common.view')}
                        </button>
                        <button
                          type="button"
                          aria-label={t('studentRequests.more')}
                          className="text-app-muted interactive-muted grid h-8 w-8 place-items-center rounded-lg"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!pageItems.length && (
                <tr>
                  <td colSpan={7} className="text-app-muted py-12 text-center">
                    {t('studentRequests.noResults')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-app-border shrink-0 border-t p-3">
          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            onPageChange={setPage}
          />
        </div>
      </div>

      {createOpen && (
        <div
          className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCreateOpen(false)
          }}
        >
          <div
            className={`border-app-border bg-surface flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border shadow-2xl ${formKind ? 'max-w-3xl' : 'max-w-md'}`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="border-app-border flex items-start justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-app text-[18px] font-semibold">
                  {formKind
                    ? t(`studentRequests.form.${formKind}.title`)
                    : t('studentRequests.modal.title')}
                </h2>
                <p className="text-app-muted mt-1">
                  {formKind
                    ? t('studentRequests.form.subtitle')
                    : t('studentRequests.modal.subtitle')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label={t('common.close')}
                className="text-app-muted interactive-muted rounded-lg p-1"
              >
                <X size={18} />
              </button>
            </div>
            {formKind ? (
              <RequestForm
                draft={draft}
                currentLocation={currentLocation}
                isSubmitting={isSubmitting}
                setDraft={setDraft}
                onSubmit={(event) => void submitRequest(event)}
                onBack={() => setFormKind(null)}
              />
            ) : (
              <RequestKindPicker onSelect={selectKind} onCancel={() => setCreateOpen(false)} />
            )}
          </div>
        </div>
      )}

      {detailRequest && (
        <RequestDetailModal
          kind={detailRequest.kind}
          data={detailData}
          isLoading={isDetailLoading}
          locale={locale}
          billRefreshToken={billRefreshToken}
          onClose={() => setDetailRequest(null)}
          onPayBill={setPayingBill}
          onConfirmRepair={(result) => void handleConfirmRepair(result)}
        />
      )}

      {payingBill && (
        <PaymentModal
          amount={payingBill.amount}
          description={payingBill.title}
          account={MOCK_STUDENT_PAYMENT_ACCOUNT}
          title={t('bills.paymentModalTitle', { id: payingBill.id })}
          onClose={() => setPayingBill(null)}
          onConfirm={() => void handlePayBill()}
        />
      )}
    </section>
  )
}

function RequestKindPicker({
  onSelect,
  onCancel,
}: {
  onSelect: (kind: StudentRequestKind) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  return (
    <>
      <div className="app-scrollbar space-y-3 overflow-y-auto p-5">
        {(['roomTransfer', 'roomCheckout', 'supportMaintenance'] as const).map((kind) => {
          const style = KIND_STYLE[kind]
          const Icon = style.icon
          return (
            <button
              key={kind}
              type="button"
              onClick={() => onSelect(kind)}
              className="border-app-border interactive-muted flex w-full items-center gap-4 rounded-xl border p-4 text-left"
            >
              <span
                className={`${style.tone} grid h-14 w-14 shrink-0 place-items-center rounded-full`}
              >
                <Icon size={26} />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="text-app block text-sm">
                  {t(`studentRequests.kind.${kind}`)}
                </strong>
                <span className="text-app-muted mt-1 block leading-5">
                  {t(`studentRequests.modal.${kind}`)}
                </span>
              </span>
              <ArrowRight className="text-primary" size={20} />
            </button>
          )
        })}
      </div>
      <div className="border-app-border flex justify-end border-t p-4">
        <Button variant="secondary" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </>
  )
}

function RequestForm({
  draft,
  currentLocation,
  isSubmitting,
  setDraft,
  onSubmit,
  onBack,
}: {
  draft: StudentRequestDraft
  currentLocation: RoomTransferPlace
  isSubmitting: boolean
  setDraft: (draft: StudentRequestDraft) => void
  onSubmit: (event: FormEvent) => void
  onBack: () => void
}) {
  const { t } = useTranslation()
  const update = <K extends keyof StudentRequestDraft>(key: K, value: StudentRequestDraft[K]) =>
    setDraft({ ...draft, [key]: value })
  return (
    <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
        <div className="mb-5 flex items-center justify-center gap-3">
          <span className="bg-primary text-on-primary grid h-6 w-6 place-items-center rounded-full font-semibold">
            1
          </span>
          <span className="text-primary font-semibold">
            {t('studentRequests.form.information')}
          </span>
          <span className="bg-app-border h-px w-24" />
          <span className="bg-surface-muted text-app-muted grid h-6 w-6 place-items-center rounded-full font-semibold">
            2
          </span>
          <span className="text-app-muted">{t('studentRequests.form.confirm')}</span>
        </div>
        {draft.kind === 'roomTransfer' && (
          <RoomTransferFields
            currentLocation={currentLocation}
            draft={draft}
            update={update as unknown as UpdateRoomTransferDraft}
          />
        )}
        {draft.kind === 'roomCheckout' && (
          <RoomCheckoutFields draft={draft} currentLocation={currentLocation} update={update} />
        )}
        {draft.kind === 'supportMaintenance' && (
          <SupportFields draft={draft} currentLocation={currentLocation} update={update} />
        )}
      </div>
      <div className="border-app-border flex justify-end gap-2 border-t p-4">
        <Button type="button" variant="secondary" onClick={onBack}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t('checkIn.submitting') : t('studentRequests.form.submit')}
        </Button>
      </div>
    </form>
  )
}

type UpdateDraft = <K extends keyof StudentRequestDraft>(
  key: K,
  value: StudentRequestDraft[K],
) => void
function RoomCheckoutFields({
  draft,
  currentLocation,
  update,
}: {
  draft: StudentRequestDraft
  currentLocation: RoomTransferPlace
  update: UpdateDraft
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      <CurrentLocationFields location={currentLocation} />
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('studentRequests.form.checkoutDate')} *
        </span>
        <input
          required
          type="date"
          value={draft.checkoutDate}
          onChange={(event) => update('checkoutDate', event.target.value)}
          className="border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5"
        />
      </label>
      <DescriptionField
        label={t('studentRequests.form.checkoutReason')}
        value={draft.description}
        onChange={(value) => update('description', value)}
      />
    </div>
  )
}
function SupportFields({
  draft,
  currentLocation,
  update,
}: {
  draft: StudentRequestDraft
  currentLocation: RoomTransferPlace
  update: UpdateDraft
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [isUploading, setIsUploading] = useState(false)
  const handleFiles = async (files: File[]) => {
    if (!files.length) return
    setIsUploading(true)
    try {
      const uploaded = await attachmentApi.uploadAll(files.slice(0, 5))
      update('attachmentIds', [...draft.attachmentIds, ...uploaded.map((item) => item.id)])
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsUploading(false)
    }
  }
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('studentRequests.form.subject', { defaultValue: 'Tiêu đề' })} *
        </span>
        <input
          required
          maxLength={200}
          value={draft.title}
          onChange={(event) => update('title', event.target.value)}
          className="border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5"
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField
          label={t('studentRequests.form.issueType')}
          value={draft.issueType}
          onChange={(value) => update('issueType', value)}
          options={['electrical', 'plumbing', 'internet', 'appliance']}
          translate
        />
        <SelectField
          label={t('studentRequests.form.location')}
          value={draft.issueLocation}
          onChange={(value) => update('issueLocation', value)}
          options={['room', 'commonArea']}
          translate
        />
      </div>
      <CurrentLocationFields location={currentLocation} />
      <fieldset>
        <legend className="text-app mb-2 font-semibold">
          {t('studentRequests.form.priority')} *
        </legend>
        <div className="flex gap-6">
          {(['low', 'medium', 'high'] as const).map((value) => (
            <label key={value} className="text-app flex items-center gap-2">
              <input
                type="radio"
                checked={draft.priority === value}
                onChange={() => update('priority', value)}
                className="accent-primary"
              />
              {t(`studentRequests.priority.${value}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <DescriptionField
        label={t('studentRequests.form.description')}
        value={draft.description}
        onChange={(value) => update('description', value)}
      />
      <label className="border-primary text-primary flex cursor-pointer items-center gap-2 rounded-lg border border-dashed px-4 py-3 font-semibold">
        <Upload size={16} />
        {isUploading
          ? t('common.loading', { defaultValue: 'Đang tải...' })
          : t('studentRequests.form.addImages')}
        <input
          type="file"
          accept="image/png,image/jpeg"
          multiple
          className="hidden"
          onChange={(event) => void handleFiles(Array.from(event.target.files ?? []))}
        />
      </label>
      {draft.attachmentIds.length > 0 && (
        <p className="text-app-muted">
          {t('checkIn.imageCount', { count: draft.attachmentIds.length })}
        </p>
      )}
    </div>
  )
}
function DateField({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (value: string) => void
  label: string
}) {
  return (
    <label className="border-app-border bg-surface-muted flex items-center gap-2 rounded-lg border px-2">
      <CalendarDays className="text-app-muted" size={15} />
      <input
        type="date"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="text-app min-w-0 bg-transparent py-2 outline-none"
      />
    </label>
  )
}

const TRANSFER_CHECKOUT_STATUS_CLASS: Record<string, string> = {
  pending: 'soft-warning',
  approved: 'soft-success',
  rejected: 'soft-danger',
}
const SUPPORT_STATUS_CLASS: Record<string, string> = {
  pending: 'soft-warning',
  received: 'soft-primary',
  repaired: 'soft-accent',
  completed: 'soft-success',
  reopened: 'soft-secondary',
  rejected: 'soft-danger',
}

function RequestDetailModal({
  kind,
  data,
  isLoading,
  locale,
  billRefreshToken,
  onClose,
  onPayBill,
  onConfirmRepair,
}: {
  kind: StudentRequestKind
  data: RoomTransferRequest | RoomCheckoutRequest | SupportMaintenanceRequest | null
  isLoading: boolean
  locale: string
  billRefreshToken: number
  onClose: () => void
  onPayBill: (bill: Bill) => void
  onConfirmRepair: (result: 'done' | 'not_done') => void
}) {
  const { t } = useTranslation()
  const dateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value))
  const money = (value: number) => `${new Intl.NumberFormat(locale).format(value)} đ`
  const statusClass =
    kind === 'supportMaintenance'
      ? SUPPORT_STATUS_CLASS[data?.status ?? 'pending']
      : TRANSFER_CHECKOUT_STATUS_CLASS[data?.status ?? 'pending']
  const statusI18nNamespace =
    kind === 'roomTransfer' ? 'roomTransfer' : kind === 'roomCheckout' ? 'roomCheckout' : 'supportMaintenance'

  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="border-app-border bg-surface flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="border-app-border flex shrink-0 items-center justify-between border-b px-5 py-4">
          <h2 className="text-app text-[18px] font-semibold">
            {t(`studentRequests.kind.${kind}`)}
          </h2>
          <div className="flex items-center gap-3">
            {data && (
              <span className={`${statusClass} status-badge`}>
                {t(`${statusI18nNamespace}.status.${data.status}`)}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close')}
              className="text-app-muted interactive-muted rounded-lg p-1"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="app-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {isLoading && (
            <p className="text-app-muted py-8 text-center">
              {t('common.loading', { defaultValue: 'Đang tải...' })}
            </p>
          )}
          {!isLoading && !data && (
            <p className="text-app-muted py-8 text-center">{t('studentRequests.detail.notFound')}</p>
          )}
          {!isLoading && data && kind === 'roomTransfer' && (
            <RoomTransferDetail request={data as RoomTransferRequest} dateTime={dateTime} />
          )}
          {!isLoading && data && kind === 'roomCheckout' && (
            <RoomCheckoutDetail
              request={data as RoomCheckoutRequest}
              dateTime={dateTime}
              money={money}
              onPayBill={onPayBill}
            />
          )}
          {!isLoading && data && kind === 'supportMaintenance' && (
            <SupportMaintenanceDetail
              request={data as SupportMaintenanceRequest}
              dateTime={dateTime}
              money={money}
              billRefreshToken={billRefreshToken}
              onPayBill={onPayBill}
              onConfirmRepair={onConfirmRepair}
            />
          )}
        </div>
      </div>
    </div>
  )
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-app mb-2 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function InfoRow({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 p-3">
      <span className="text-app-muted">{label}</span>
      <span className="text-app flex gap-2 font-medium">
        {icon && <span className="text-primary shrink-0">{icon}</span>}
        {value}
      </span>
    </div>
  )
}

function HistoryTimeline({
  history,
  dateTime,
}: {
  history: { id: string; labelKey: string; occurredAt?: string; state: 'completed' | 'current' }[]
  dateTime: (value: string) => string
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-3">
      {history.map((item) => (
        <div key={item.id} className="flex gap-3">
          <span
            className={`${item.state === 'completed' ? 'bg-primary text-on-primary' : 'border-primary text-primary border'} mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full`}
          >
            {item.state === 'completed' && <Check size={10} />}
          </span>
          <div>
            <p className="text-app font-medium">{t(item.labelKey)}</p>
            {item.occurredAt && <p className="text-app-muted mt-0.5">{dateTime(item.occurredAt)}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}

function LocationCard({
  label,
  location,
}: {
  label: string
  location: RoomTransferRequest['currentLocation']
}) {
  return (
    <div className="border-app-border bg-surface-muted min-w-0 rounded-lg border p-3">
      <p className="text-app-muted">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <Building2 className="text-primary shrink-0" size={16} />
        <strong className="text-app truncate">
          {location.room} · {location.floor}
        </strong>
      </div>
      <p className="text-app-muted mt-1 truncate">
        {location.bed} · {location.building}
      </p>
    </div>
  )
}

function AttachmentList({ attachments }: { attachments: { id: string; name: string; kind: string; url?: string }[] }) {
  const { t } = useTranslation()
  if (!attachments.length) return <p className="text-app-muted">{t('roomTransfer.details.noAttachments')}</p>
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {attachments.map((attachment) => (
        <a
          key={attachment.id}
          href={attachment.url ?? '#'}
          target="_blank"
          rel="noreferrer"
          className="border-app-border interactive-muted flex min-w-0 items-center gap-2 rounded-lg border p-2 text-left"
        >
          <span className={attachment.kind === 'document' ? 'soft-danger' : 'soft-primary'}>
            <span className="grid h-8 w-8 place-items-center rounded-lg">
              {attachment.kind === 'document' ? <FileText size={16} /> : <Image size={16} />}
            </span>
          </span>
          <span className="text-app min-w-0 flex-1 truncate font-medium">{attachment.name}</span>
        </a>
      ))}
    </div>
  )
}

function BillRow({ bill, money, onPayBill }: { bill: Bill; money: (value: number) => string; onPayBill: (bill: Bill) => void }) {
  const { t } = useTranslation()
  return (
    <div className="border-app-border flex items-center justify-between gap-2 rounded-lg border p-2.5">
      <div className="min-w-0">
        <p className="text-app truncate font-medium">{bill.title}</p>
        <p className="text-app-muted">{bill.id}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span className="text-app font-semibold">{money(bill.amount)}</span>
        {bill.status === 'pending' || bill.status === 'failed' ? (
          <button
            type="button"
            onClick={() => onPayBill(bill)}
            className="border-primary text-primary hover:bg-surface-muted inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold"
          >
            <Wallet size={14} /> {t('bills.pay')}
          </button>
        ) : (
          <span className="status-badge soft-success">{t(`bills.status.${bill.status}`)}</span>
        )}
      </div>
    </div>
  )
}

function LinkedBill({
  billId,
  money,
  refreshToken,
  onPayBill,
}: {
  billId: string
  money: (value: number) => string
  refreshToken: number
  onPayBill: (bill: Bill) => void
}) {
  const [bill, setBill] = useState<Bill | null>(null)
  useEffect(() => {
    let cancelled = false
    billApi
      .getById(billId)
      .then((result) => {
        if (!cancelled) setBill(result)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [billId, refreshToken])
  if (!bill) return null
  return (
    <div className="mt-2">
      <BillRow bill={bill} money={money} onPayBill={onPayBill} />
    </div>
  )
}

function RoomTransferDetail({
  request,
  dateTime,
}: {
  request: RoomTransferRequest
  dateTime: (value: string) => string
}) {
  const { t } = useTranslation()
  return (
    <>
      <DetailSection title={t('roomTransfer.details.transferInfo')}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <LocationCard label={t('roomTransfer.details.currentRoom')} location={request.currentLocation} />
          <ArrowRight className="text-primary" size={18} />
          <LocationCard label={t('roomTransfer.details.desiredRoom')} location={request.desiredLocation} />
        </div>
      </DetailSection>
      <DetailSection title={t('roomTransfer.details.reason')}>
        <p className="border-app-border bg-surface-muted text-app rounded-lg border p-3 leading-5">
          {request.reason}
        </p>
      </DetailSection>
      <DetailSection
        title={`${t('roomTransfer.details.attachments')} (${request.attachments.length})`}
      >
        <AttachmentList attachments={request.attachments} />
      </DetailSection>
      <DetailSection title={t('roomTransfer.details.history')}>
        <HistoryTimeline history={request.history} dateTime={dateTime} />
      </DetailSection>
    </>
  )
}

function RoomCheckoutDetail({
  request,
  dateTime,
  money,
  onPayBill,
}: {
  request: RoomCheckoutRequest
  dateTime: (value: string) => string
  money: (value: number) => string
  onPayBill: (bill: Bill) => void
}) {
  const { t } = useTranslation()
  const date = new Intl.DateTimeFormat().format(new Date(`${request.expectedCheckoutDate}T00:00:00`))
  return (
    <>
      <DetailSection title={t('roomCheckout.details.currentRoom')}>
        <div className="border-app-border bg-surface-muted flex items-center gap-3 rounded-lg border p-3">
          <span className="soft-primary grid h-10 w-10 shrink-0 place-items-center rounded-lg">
            <Building2 size={18} />
          </span>
          <div>
            <strong className="text-app">
              {request.room} · {request.floor}
            </strong>
            <p className="text-app-muted mt-1">
              {request.bed} · {request.building}
            </p>
          </div>
        </div>
      </DetailSection>
      <DetailSection title={t('roomCheckout.details.requestInfo')}>
        <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
          <InfoRow label={t('roomCheckout.details.expectedDate')} value={date} icon={<CalendarDays size={15} />} />
          <InfoRow label={t('roomCheckout.details.reason')} value={request.reason} icon={<FileText size={15} />} />
          <InfoRow label={t('roomCheckout.details.studentNote')} value={request.studentNote || '—'} />
        </div>
      </DetailSection>
      <DetailSection
        title={`${t('roomCheckout.details.attachments')} (${request.attachments.length})`}
      >
        <AttachmentList attachments={request.attachments} />
      </DetailSection>
      {request.status === 'approved' && request.depositAmount !== null && (
        <DetailSection title={t('roomCheckout.details.settlement')}>
          <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
            <InfoRow label={t('roomCheckout.details.depositAmount')} value={money(request.depositAmount)} icon={<Wallet size={15} />} />
            <InfoRow label={t('roomCheckout.details.outstandingDebt')} value={money(request.outstandingDebt ?? 0)} />
            <InfoRow label={t('roomCheckout.details.depositRefundAmount')} value={money(request.depositRefundAmount ?? 0)} />
            <InfoRow label={t('roomCheckout.details.remainingDebtAfterDeposit')} value={money(request.remainingDebtAfterDeposit ?? 0)} />
          </div>
          {request.bills.length > 0 && (
            <div className="mt-2 space-y-2">
              {request.bills.map((bill) => (
                <BillRow key={bill.id} bill={bill} money={money} onPayBill={onPayBill} />
              ))}
            </div>
          )}
        </DetailSection>
      )}
      <DetailSection title={t('roomCheckout.details.history')}>
        <HistoryTimeline history={request.history} dateTime={dateTime} />
      </DetailSection>
    </>
  )
}

function SupportMaintenanceDetail({
  request,
  dateTime,
  money,
  billRefreshToken,
  onPayBill,
  onConfirmRepair,
}: {
  request: SupportMaintenanceRequest
  dateTime: (value: string) => string
  money: (value: number) => string
  billRefreshToken: number
  onPayBill: (bill: Bill) => void
  onConfirmRepair: (result: 'done' | 'not_done') => void
}) {
  const { t } = useTranslation()
  return (
    <>
      <DetailSection title={t('supportMaintenance.details.requestInfo')}>
        <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
          <InfoRow label={t('supportMaintenance.details.subject')} value={request.title} />
          <InfoRow
            label={t('supportMaintenance.details.issueType')}
            value={t(`supportMaintenance.issueType.${request.issueType}`)}
            icon={<Wrench size={15} />}
          />
          <InfoRow
            label={t('supportMaintenance.details.location')}
            value={request.room ? `${request.building} · ${request.room}` : request.building}
            icon={<Building2 size={15} />}
          />
          <InfoRow label={t('supportMaintenance.details.description')} value={request.description} />
          <InfoRow
            label={t('supportMaintenance.details.priority')}
            value={t(`supportMaintenance.priority.${request.priority}`)}
          />
        </div>
      </DetailSection>
      <DetailSection
        title={`${t('supportMaintenance.details.attachments')} (${request.attachments.length})`}
      >
        <AttachmentList attachments={request.attachments} />
      </DetailSection>
      {request.costAmount !== null && (
        <DetailSection title={t('supportMaintenance.details.costInfo')}>
          <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
            <InfoRow label={t('supportMaintenance.details.costAmount')} value={money(request.costAmount)} />
            {request.costResponsibility && (
              <InfoRow
                label={t('supportMaintenance.details.costResponsibility')}
                value={t(`supportMaintenance.costResponsibility.${request.costResponsibility}`)}
              />
            )}
          </div>
          {request.billId && (
            <LinkedBill
              billId={request.billId}
              money={money}
              refreshToken={billRefreshToken}
              onPayBill={onPayBill}
            />
          )}
        </DetailSection>
      )}
      {(request.studentFeedbackNote || request.reopenCount > 0) && (
        <DetailSection title={t('supportMaintenance.details.studentFeedback')}>
          <div className="border-app-border bg-surface-muted rounded-lg border p-3">
            <p className="text-app-muted">
              {t('supportMaintenance.details.reopenCount', { count: request.reopenCount })}
            </p>
            {request.studentFeedbackNote && (
              <p className="text-app mt-1">{request.studentFeedbackNote}</p>
            )}
          </div>
        </DetailSection>
      )}
      {request.status === 'repaired' && (
        <DetailSection title={t('studentRequests.detail.confirmRepairTitle')}>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => onConfirmRepair('not_done')}>
              <span className="flex items-center justify-center gap-2">
                <ThumbsDown size={15} /> {t('studentRequests.detail.notDone')}
              </span>
            </Button>
            <Button onClick={() => onConfirmRepair('done')}>
              <span className="flex items-center justify-center gap-2">
                <ThumbsUp size={15} /> {t('studentRequests.detail.done')}
              </span>
            </Button>
          </div>
        </DetailSection>
      )}
      <DetailSection title={t('supportMaintenance.details.history')}>
        <HistoryTimeline history={request.history} dateTime={dateTime} />
      </DetailSection>
    </>
  )
}
