import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import { TabButton } from '../../../common/components/Tabs'
import { DatePicker } from '../../../common/components/DateTimePicker'
import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { MultiFileUpload } from '../../../common/components/MultiFileUpload/MultiFileUpload'
import { RequiredMark } from '../../../common/components/RequiredMark'
/*eslint-disable */
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  DoorOpen,
  FileText,
  Image,
  Inbox,
  Plus,
  ThumbsDown,
  ThumbsUp,
  Upload,
  Wallet,
  Wrench,
  X,
  XCircle,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useNotifyRefresh } from '../../../common/hooks/useNotifyRefresh'
import { useNavigate, useSearchParams } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import {
  Button,
  CurrentLocationFields,
  DescriptionField,
  FieldError,
  PriceDifferencePreview,
  Pagination,
  RoomTransferFields,
  SearchDateRange,
  SearchToolbar,
  SelectField,
  StatCard,
  StatCardGrid,
  type FieldErrors,
} from '../../../common/components'
import {
  PageSkeleton,
  SkeletonCard,
  SkeletonPageHeader,
  SkeletonStatCards,
  SkeletonTablePanel,
  motionIndex,
} from '../../../common/components/Motion'
import { EMPTY_ROOM_TRANSFER_DRAFT } from '../../../common/constants'
import { PERMISSIONS } from '../../../common/constants/permissions'
import { getErrorMessage } from '../../../common/services/interceptor'
import { hasPermission } from '../../../common/utils/permission'
import type {
  ApiError,
  AttachmentRecord,
  Bill,
  BillStatus,
  RoomCheckoutRequest,
  RoomTransferAttachment,
  RoomTransferPlace,
  RoomTransferRequest,
  StudentRequest,
  StudentRequestDraft,
  StudentRequestKind,
  StudentRequestStatus,
  SupportMaintenanceRequest,
  UpdateRoomTransferDraft,
} from '../../../common/types'
import { attachmentApi } from '../../attachments/api/attachment.api'
import { BillPaymentModal } from '../../bills/components/BillPaymentModal'
import { residencyRecordApi } from '../../records/api/residency-record.api'
import { roomCheckoutRequestApi } from '../../room-checkout-requests/api/room-checkout-request.api'
import { CheckoutRefundSummary } from '../../room-checkout-requests/components/CheckoutRefundSummary'
import {
  isTransferAwaitingProcessing,
  roomTransferRequestApi,
  TRANSFER_AWAITING_PROCESSING,
  type RoomTransferPricePreview,
} from '../../room-transfer-requests/api/room-transfer-request.api'
import { supportMaintenanceRequestApi } from '../../support-maintenance-requests/api/support-maintenance-request.api'
import { DepartureBlockers } from '../components/DepartureBlockers'
import { isDepartureNotReady, useDepartureCheck } from '../hooks/useDepartureCheck'
import { useMyRequests } from '../hooks/useMyRequests'
import { formatDate, formatDateTime } from '../../../common/utils/date'

type ConfirmRepairHandler = (
  result: 'done' | 'not_done',
  feedback?: { note?: string; attachmentIds?: string[] },
) => void

const EMPTY_LOCATION: RoomTransferPlace = { building: '—', room: '—', bed: '—' }

/** Ngày hôm nay theo giờ máy (yyyy-MM-dd) — không dùng toISOString vì bị lệch múi giờ. */
function todayIso() {
  const now = new Date()
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
/** Ngày mai theo giờ máy (yyyy-MM-dd). */
function tomorrowIso() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
function dayBefore(iso: string) {
  const date = new Date(`${iso}T00:00:00`)
  date.setDate(date.getDate() - 1)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
/** Ô nào của form bị ảnh hưởng khi một trường trong bản nháp thay đổi (để xóa lỗi cũ). */
const FIELD_OF_DRAFT_KEY: Partial<Record<keyof StudentRequestDraft, string[]>> = {
  title: ['title'],
  description: ['description'],
  desiredRoomId: ['room'],
  desiredBedId: ['room'],
  preferredInspectionDate: ['inspectionDate'],
  checkoutDate: ['checkoutDate', 'inspectionDate'],
}

/** Kiểm tra bản nháp, trả về lỗi theo từng ô (rỗng = hợp lệ). */
function validateDraft(
  kind: StudentRequestKind,
  draft: StudentRequestDraft,
  t: (key: string) => string,
): FieldErrors {
  const errors: FieldErrors = {}
  const today = todayIso()
  const required = t('studentRequests.messages.fieldRequired')
  const checkDate = (value: string) =>
    !value
      ? t('studentRequests.messages.dateRequired')
      : value < today
        ? t('studentRequests.messages.datePast')
        : undefined
  if (kind === 'roomTransfer') {
    if (!draft.desiredRoomId || !draft.desiredBedId)
      errors.room = t('studentRequests.messages.chooseRoom')
    errors.inspectionDate = checkDate(draft.preferredInspectionDate)
  }
  if (kind === 'roomCheckout') {
    errors.checkoutDate = !draft.checkoutDate
      ? t('studentRequests.messages.dateRequired')
      : draft.checkoutDate <= today
        ? t('studentRequests.messages.checkoutDatePast')
        : undefined
    errors.inspectionDate =
      checkDate(draft.preferredInspectionDate) ??
      (draft.checkoutDate && draft.preferredInspectionDate >= draft.checkoutDate
        ? t('studentRequests.messages.inspectionAfterCheckout')
        : undefined)
  }
  if (kind === 'supportMaintenance' && !draft.title.trim()) errors.title = required
  if (!draft.description.trim()) errors.description = required
  return Object.fromEntries(Object.entries(errors).filter(([, value]) => value))
}

const STATUS_CLASS: Record<StudentRequestStatus, string> = {
  pending: 'soft-warning',
  inspection_scheduled: 'soft-primary',
  inspected: 'soft-accent',
  awaiting_settlement: 'soft-accent',
  approved: 'soft-success',
  rejected: 'soft-danger',
  expired: 'bg-surface-muted text-app-muted',
  received: 'soft-primary',
  repaired: 'soft-accent',
  completed: 'soft-success',
  reopened: 'soft-secondary',
}
const KIND_STYLE: Record<StudentRequestKind, { icon: typeof Wrench; tone: string }> = {
  roomTransfer: { icon: ArrowLeftRight, tone: 'soft-accent' },
  roomCheckout: { icon: DoorOpen, tone: 'soft-danger' },
  supportMaintenance: { icon: Wrench, tone: 'soft-warning' },
}
const BILL_STATUS_CLASS: Record<BillStatus, string> = {
  pending: 'soft-warning',
  paid: 'soft-success',
  failed: 'soft-danger',
  cancelled: 'bg-surface-muted text-app-muted',
}
const EMPTY_DRAFT: StudentRequestDraft = {
  kind: 'roomTransfer',
  ...EMPTY_ROOM_TRANSFER_DRAFT,
  checkoutDate: '',
  preferredInspectionDate: '',
  issueType: 'electrical',
  issueLocation: 'room',
  priority: 'medium',
  title: '',
  description: '',
  attachmentIds: [],
}

export function StudentRequestsPage() {
  const [searchParams] = useSearchParams()
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const { user } = useAuthStore()
  const { requests, isLoading: requestsLoading, reload } = useMyRequests()
  // Lần tải đầu đã xong; trước đó cả trang là khung chờ.
  const [ready, setReady] = useState(false)
  if (!ready && !requestsLoading) setReady(true)
  const [currentLocation, setCurrentLocation] = useState<RoomTransferPlace>(EMPTY_LOCATION)
  /** null = đang kiểm tra / không xác định được; false = chưa có chỗ ở KTX. */
  const [isResident, setIsResident] = useState<boolean | null>(null)
  const [activeKind, setActiveKind] = useState<'all' | StudentRequestKind>('all')
  const [keyword, setKeyword] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [createOpen, setCreateOpen] = useState(false)
  const [formKind, setFormKind] = useState<StudentRequestKind | null>(null)
  const [draft, setDraft] = useState<StudentRequestDraft>(EMPTY_DRAFT)
  // Chuyển/trả phòng: còn là trưởng phòng hoặc còn công nợ thì phải xử lý xong mới mở form.
  const departure = useDepartureCheck(
    createOpen && (formKind === 'roomTransfer' || formKind === 'roomCheckout'),
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formErrors, setFormErrors] = useState<FieldErrors>({})
  const [detailRequest, setDetailRequest] = useState<{
    kind: StudentRequestKind
    id: string
  } | null>(null)
  const [detailData, setDetailData] = useState<
    RoomTransferRequest | RoomCheckoutRequest | SupportMaintenanceRequest | null
  >(null)
  const [isDetailLoading, setIsDetailLoading] = useState(false)
  const [pricePreview, setPricePreview] = useState<RoomTransferPricePreview | null>(null)
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)
  const [payingBill, setPayingBill] = useState<Bill | null>(null)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  const openDetail = (kind: StudentRequestKind, id: string) => {
    setDetailRequest({ kind, id })
  }

  useEffect(() => {
    const kind = searchParams.get('kind')
    const id = searchParams.get('id')
    if (
      id &&
      (kind === 'roomTransfer' || kind === 'roomCheckout' || kind === 'supportMaintenance')
    ) {
      setDetailRequest({ kind, id })
    }
  }, [searchParams])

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
  }, [detailRequest])

  // BQL vừa xử lý (thông báo realtime) → tải lại danh sách và chi tiết đang mở.
  useNotifyRefresh([ROUTE_PATHS.studentRequests], () => {
    void reload()
    if (detailRequest) void loadDetail(detailRequest.kind, detailRequest.id)
  })

  useEffect(() => {
    if (
      detailRequest?.kind !== 'roomTransfer' ||
      !detailData ||
      !(TRANSFER_AWAITING_PROCESSING as readonly string[]).includes(detailData.status)
    ) {
      setPricePreview(null)
      return
    }
    let cancelled = false
    setIsLoadingPreview(true)
    roomTransferRequestApi
      .previewPrice(detailData.id)
      .then((preview) => {
        if (!cancelled) setPricePreview(preview)
      })
      .catch(() => {
        if (!cancelled) setPricePreview(null)
      })
      .finally(() => {
        if (!cancelled) setIsLoadingPreview(false)
      })
    return () => {
      cancelled = true
    }
  }, [detailRequest?.kind, detailData?.status, detailData?.id])

  const handleConfirmRepair = async (
    result: 'done' | 'not_done',
    feedback?: { note?: string; attachmentIds?: string[] },
  ) => {
    if (!detailRequest || detailRequest.kind !== 'supportMaintenance') return
    try {
      await supportMaintenanceRequestApi.confirm(detailRequest.id, {
        result,
        note: feedback?.note,
        attachmentIds: feedback?.attachmentIds,
      })
      await loadDetail(detailRequest.kind, detailRequest.id)
      await reload()
      notify(t('studentRequests.detail.confirmSuccess'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    }
  }

  // Webhook SePay đã xác nhận tiền: tải lại chi tiết yêu cầu (tất toán có thể vừa hoàn tất).
  const handleBillPaid = async () => {
    if (!detailRequest) return
    try {
      await loadDetail(detailRequest.kind, detailRequest.id)
      await reload()
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    }
  }

  useEffect(() => {
    residencyRecordApi
      .getMine()
      .then((record) => {
        // Chưa có hồ sơ cư trú hoặc hồ sơ mới nhất là trả phòng → chưa ở KTX.
        const resident = !!record && record.recordType !== 'checkout' && !!record.roomId
        setIsResident(resident)
        if (!record || !resident) return
        setCurrentLocation({
          building: record.buildingName ?? '—',
          room: record.roomCode ?? '—',
          bed: record.bedCode ?? '—',
        })
      })
      // Không xác định được → không chặn ở FE, để BE kiểm tra.
      .catch(() => setIsResident(true))
  }, [])

  const permissionByKind: Record<StudentRequestKind, string> = {
    roomTransfer: PERMISSIONS.ROOM_TRANSFER_READ,
    roomCheckout: PERMISSIONS.ROOM_CHECKOUT_READ,
    supportMaintenance: PERMISSIONS.MAINTENANCE_READ,
  }
  const allowedKinds = (Object.keys(permissionByKind) as StudentRequestKind[]).filter((kind) =>
    hasPermission(user, permissionByKind[kind]),
  )
  const visibleRequests = requests.filter((item) => allowedKinds.includes(item.kind))
  const totals = useMemo(
    () => ({
      total: visibleRequests.length,
      pending: visibleRequests.filter((item) => item.status === 'pending').length,
      approved: visibleRequests.filter((item) => item.status === 'approved').length,
      rejected: visibleRequests.filter((item) => item.status === 'rejected').length,
    }),
    [visibleRequests],
  )
  const kindCount = (kind: StudentRequestKind) =>
    visibleRequests.filter((item) => item.kind === kind).length
  const filtered = useMemo(() => {
    const search = keyword.trim().toLocaleLowerCase(locale)
    return visibleRequests.filter((item) => {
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
  }, [activeKind, fromDate, keyword, locale, toDate, visibleRequests])
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)))
  const pageItems = filtered.slice((safePage - 1) * pageSize, safePage * pageSize)

  const openCreate = () => {
    if (isResident === false) {
      notify(t('studentRequests.messages.notResident'), 'warning')
      return
    }
    setFormKind(null)
    setDraft(EMPTY_DRAFT)
    setFormErrors({})
    setCreateOpen(true)
  }
  const selectKind = (kind: StudentRequestKind) => {
    setFormKind(kind)
    setDraft({ ...EMPTY_DRAFT, kind })
    setFormErrors({})
  }
  const submitRequest = async (event: FormEvent) => {
    event.preventDefault()
    if (!formKind) return
    if (isResident === false) {
      notify(t('studentRequests.messages.notResident'), 'warning')
      return
    }
    const errors = validateDraft(formKind, draft, t)
    setFormErrors(errors)
    if (Object.keys(errors).length) {
      // Cuộn tới ô lỗi đầu tiên sau khi React vẽ dòng báo lỗi.
      const form = event.currentTarget as HTMLFormElement
      requestAnimationFrame(() =>
        form
          .querySelector('[data-field-error]')
          ?.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      )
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
          preferredInspectionDate: draft.preferredInspectionDate,
          priceDifferenceAcknowledged: draft.priceDifferenceRequired
            ? draft.priceDifferenceAcknowledged
            : undefined,
        })
      } else if (formKind === 'roomCheckout') {
        await roomCheckoutRequestApi.create({
          expectedCheckoutDate: draft.checkoutDate,
          preferredInspectionDate: draft.preferredInspectionDate,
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
      // Vừa phát sinh nợ hoặc vừa nhận vai trò trưởng phòng trong lúc điền form.
      if (isDepartureNotReady(e)) void departure.reload()
      const isDateError = (e as ApiError).code === 'INSPECTION_DATE_INVALID'
      notify(getErrorMessage(e), isDateError ? 'warning' : 'error')
    } finally {
      setIsSubmitting(false)
    }
  }
  const hasFilters = !!keyword.trim() || !!fromDate || !!toDate || activeKind !== 'all'
  const clearFilters = () => {
    setKeyword('')
    setFromDate('')
    setToDate('')
    setActiveKind('all')
    setPage(1)
  }
  const statCards = [
    { key: 'total', icon: Inbox, value: totals.total, tone: 'blue' },
    { key: 'pending', icon: Clock3, value: totals.pending, tone: 'orange' },
    { key: 'approved', icon: CheckCircle2, value: totals.approved, tone: 'green' },
    { key: 'rejected', icon: XCircle, value: totals.rejected, tone: 'red' },
  ] as const
  const tabs: Array<{ key: 'all' | StudentRequestKind; count: number }> = [
    { key: 'all', count: visibleRequests.length },
    ...allowedKinds.map((kind) => ({ key: kind, count: kindCount(kind) })),
  ]

  if (!ready)
    return (
      <PageSkeleton className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
        <SkeletonPageHeader title={t('studentRequests.title')} actions={['w-36']} />
        <SkeletonStatCards count={4} />
        <SkeletonTablePanel toolbar tabs={4} columns={3} className="flex-1" />
      </PageSkeleton>
    )

  return (
    <section className="flex h-full min-h-0 flex-col gap-3 overflow-hidden text-[13px]">
      <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 sm:h-14 sm:flex-nowrap">
        <div>
          <StudentSectionHeader itemId="student-requests" title={t('studentRequests.title')} />
        </div>
        {allowedKinds.length > 0 && (
          <Button onClick={openCreate} disabled={isResident === null}>
            <span className="flex items-center gap-2">
              <Plus size={16} /> {t('studentRequests.create')}
            </span>
          </Button>
        )}
      </header>

      <StatCardGrid count={4} className="motion-stagger">
        {statCards.map(({ key, icon, value, tone }) => (
          <StatCard
            key={key}
            size="sm"
            tone={tone}
            icon={icon}
            loading={requestsLoading}
            label={t(`studentRequests.stats.${key}`)}
            value={value}
          />
        ))}
      </StatCardGrid>

      <div className="border-app-border bg-surface flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
        <div className="border-app-border flex shrink-0 flex-col gap-2 border-b p-3">
          <SearchToolbar<{ fromDate: string; toDate: string }>
            keyword={keyword}
            onSearch={(value) => {
              setKeyword(value)
              setPage(1)
            }}
            placeholder={t('studentRequests.search')}
            filters={{ fromDate, toDate }}
            defaultFilters={{ fromDate: '', toDate: '' }}
            onApply={(next) => {
              setFromDate(next.fromDate)
              setToDate(next.toDate)
              setPage(1)
            }}
            activeChips={[
              ...(fromDate
                ? [
                    {
                      key: 'fromDate' as const,
                      label: `${t('studentRequests.fromDate')} ${fromDate}`,
                    },
                  ]
                : []),
              ...(toDate
                ? [{ key: 'toDate' as const, label: `${t('studentRequests.toDate')} ${toDate}` }]
                : []),
            ]}
            renderFields={(draft, setField) => (
              <SearchDateRange
                label={t('searchToolbar.fields.dateRange')}
                from={draft.fromDate}
                to={draft.toDate}
                onFromChange={(value) => setField('fromDate', value)}
                onToChange={(value) => setField('toDate', value)}
              />
            )}
          />
          <div role="tablist" className="app-scrollbar flex overflow-x-auto">
            {tabs.map((tab) => (
              <TabButton
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveKind(tab.key)
                  setPage(1)
                }}
                active={activeKind === tab.key}
              >
                {t(`studentRequests.tabs.${tab.key}`)} ({tab.count})
              </TabButton>
            ))}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-visible md:overflow-hidden">
          {requestsLoading ? (
            <div className="grid gap-3 p-3 lg:grid-cols-2">
              {[0, 1, 2, 3].map((index) => (
                <SkeletonCard key={index} lines={2} label={t('common.loading')} />
              ))}
            </div>
          ) : visibleRequests.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <span className="soft-primary grid h-14 w-14 place-items-center rounded-2xl">
                <Inbox size={26} />
              </span>
              <p className="text-app mt-1 text-base font-semibold">
                {t('studentRequests.emptyTitle')}
              </p>
              <p className="text-app-muted max-w-sm text-sm">{t('studentRequests.emptyHint')}</p>
              {allowedKinds.length > 0 && (
                <Button className="mt-2" onClick={openCreate} disabled={isResident === null}>
                  <span className="flex items-center gap-2">
                    <Plus size={16} /> {t('studentRequests.create')}
                  </span>
                </Button>
              )}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
              <p className="text-app text-sm font-medium">{t('studentRequests.noResults')}</p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-primary text-sm font-semibold underline underline-offset-4"
                >
                  {t('studentRequests.clearFilters')}
                </button>
              )}
            </div>
          ) : (
            <>
              <ul className="app-scrollbar grid min-h-0 flex-1 content-start gap-3 overflow-y-auto p-3 lg:grid-cols-2">
                {pageItems.map((request) => (
                  <li key={`${request.kind}-${request.id}`}>
                    <RequestCard
                      request={request}
                      submittedAt={formatDateTime(new Date(request.submittedAt))}
                      onOpen={() => openDetail(request.kind, request.id)}
                    />
                  </li>
                ))}
              </ul>
              <div className="border-app-border shrink-0 border-t px-3 py-2.5">
                <Pagination
                  currentPage={safePage}
                  pageSize={pageSize}
                  totalItems={filtered.length}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size)
                    setPage(1)
                  }}
                />
              </div>
            </>
          )}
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
            {departure.blockers ? (
              <DepartureBlockers
                check={departure.blockers}
                isLoading={departure.isLoading}
                onReload={() => void departure.reload()}
                onClose={() => setFormKind(null)}
              />
            ) : departure.isChecking ? (
              <div className="p-5">
                <SkeletonCard lines={4} label={t('common.loading')} />
              </div>
            ) : formKind ? (
              <RequestForm
                draft={draft}
                errors={formErrors}
                onFieldChange={(key) => {
                  const fields = FIELD_OF_DRAFT_KEY[key]
                  if (!fields) return
                  setFormErrors((current: FieldErrors) =>
                    fields.some((field) => current[field])
                      ? Object.fromEntries(
                          Object.entries(current).filter(([field]) => !fields.includes(field)),
                        )
                      : current,
                  )
                }}
                currentLocation={currentLocation}
                isSubmitting={isSubmitting}
                setDraft={setDraft}
                onSubmit={(event) => void submitRequest(event)}
                onBack={() => setFormKind(null)}
              />
            ) : (
              <RequestKindPicker
                allowedKinds={allowedKinds}
                onSelect={selectKind}
                onCancel={() => setCreateOpen(false)}
              />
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
          pricePreview={pricePreview}
          isLoadingPreview={isLoadingPreview}
          onClose={() => setDetailRequest(null)}
          onPayBill={setPayingBill}
          onConfirmRepair={(result, feedback) => void handleConfirmRepair(result, feedback)}
        />
      )}

      {payingBill && (
        <BillPaymentModal
          billId={payingBill.id}
          title={payingBill.title}
          onClose={() => setPayingBill(null)}
          onPaid={() => void handleBillPaid()}
        />
      )}
    </section>
  )
}

/** Một yêu cầu trong danh sách: loại, nội dung tóm tắt, ngày gửi và trạng thái; bấm để xem chi tiết. */
function RequestCard({
  request,
  submittedAt,
  onOpen,
}: {
  request: StudentRequest
  submittedAt: string
  onOpen: () => void
}) {
  const { t } = useTranslation()
  const kind = KIND_STYLE[request.kind]
  const KindIcon = kind.icon
  return (
    <button type="button" onClick={onOpen} className="student-request-card group">
      <span className={`${kind.tone} grid h-10 w-10 shrink-0 place-items-center rounded-xl`}>
        <KindIcon size={18} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-app text-sm font-semibold">
            {t(`studentRequests.kind.${request.kind}`)}
          </span>
          <span className={`${STATUS_CLASS[request.status]} status-badge text-xs font-medium`}>
            {t(`studentRequests.status.${request.status}`)}
          </span>
          {request.billStatus && (
            <span className={`${BILL_STATUS_CLASS[request.billStatus]} status-badge text-xs`}>
              {t(`bills.status.${request.billStatus}`)}
            </span>
          )}
        </span>
        <span className="text-app mt-1 line-clamp-2 block text-sm leading-5">
          {request.summary}
        </span>
        <span className="text-app-muted mt-1.5 flex items-center gap-1 text-xs">
          <CalendarDays size={12} className="shrink-0" />
          {submittedAt}
          <span aria-hidden>·</span>
          <span className="truncate">{request.id}</span>
        </span>
      </span>
      <ChevronRight
        size={18}
        className="text-app-muted mt-2.5 shrink-0 transition-transform group-hover:translate-x-0.5"
      />
    </button>
  )
}

function RequestKindPicker({
  allowedKinds,
  onSelect,
  onCancel,
}: {
  allowedKinds: StudentRequestKind[]
  onSelect: (kind: StudentRequestKind) => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  return (
    <>
      <div className="app-scrollbar space-y-3 overflow-y-auto p-5">
        {allowedKinds.map((kind) => {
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
  errors,
  onFieldChange,
  currentLocation,
  isSubmitting,
  setDraft,
  onSubmit,
  onBack,
}: {
  draft: StudentRequestDraft
  errors: FieldErrors
  onFieldChange: (key: keyof StudentRequestDraft) => void
  currentLocation: RoomTransferPlace
  isSubmitting: boolean
  setDraft: Dispatch<SetStateAction<StudentRequestDraft>>
  onSubmit: (event: FormEvent) => void
  onBack: () => void
}) {
  const { t } = useTranslation()
  const update = <K extends keyof StudentRequestDraft>(key: K, value: StudentRequestDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    onFieldChange(key)
  }
  return (
    // noValidate: bỏ bong bóng lỗi mặc định (tiếng Anh) của trình duyệt, báo lỗi ngay dưới từng ô.
    <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="app-scrollbar min-h-0 flex-1 overflow-y-auto p-5 text-sm">
        {draft.kind === 'roomTransfer' && (
          <RoomTransferFields
            currentLocation={currentLocation}
            draft={draft}
            errors={errors}
            update={update as unknown as UpdateRoomTransferDraft}
          />
        )}
        {draft.kind === 'roomCheckout' && (
          <RoomCheckoutFields
            draft={draft}
            errors={errors}
            currentLocation={currentLocation}
            update={update}
          />
        )}
        {draft.kind === 'supportMaintenance' && (
          <SupportFields
            draft={draft}
            errors={errors}
            currentLocation={currentLocation}
            update={update}
          />
        )}
      </div>
      <div className="border-app-border flex justify-end gap-2 border-t p-4">
        <Button type="button" variant="secondary" onClick={onBack}>
          {t('common.cancel')}
        </Button>
        <Button
          type="submit"
          disabled={
            isSubmitting ||
            (draft.kind === 'roomTransfer' &&
              draft.priceDifferenceRequired &&
              !draft.priceDifferenceAcknowledged)
          }
        >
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
  errors,
  currentLocation,
  update,
}: {
  draft: StudentRequestDraft
  errors: FieldErrors
  currentLocation: RoomTransferPlace
  update: UpdateDraft
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-4">
      <CurrentLocationFields location={currentLocation} />
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('studentRequests.form.checkoutDate')}
          <RequiredMark />
        </span>
        <DatePicker
          required
          min={tomorrowIso()}
          value={draft.checkoutDate}
          onChange={(value) => update('checkoutDate', value)}
          className={`border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5 ${errors.checkoutDate ? 'is-invalid' : ''}`}
        />
        <FieldError message={errors.checkoutDate} />
      </label>
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('studentRequests.form.preferredInspectionDate')}
          <RequiredMark />
        </span>
        <DatePicker
          required
          min={todayIso()}
          max={draft.checkoutDate ? dayBefore(draft.checkoutDate) : undefined}
          value={draft.preferredInspectionDate}
          onChange={(value) => update('preferredInspectionDate', value)}
          className={`border-app-border bg-surface-muted text-app focus-token w-full rounded-lg border p-2.5 ${errors.inspectionDate ? 'is-invalid' : ''}`}
        />
        <FieldError message={errors.inspectionDate} />
        <span className="text-app-muted mt-1 block">
          {t('studentRequests.form.preferredInspectionHint')}
        </span>
        {draft.checkoutDate && dayBefore(draft.checkoutDate) < todayIso() && (
          <span className="soft-danger mt-1.5 block rounded-lg p-2">
            {t('studentRequests.form.inspectionDateTooClose')}
          </span>
        )}
      </label>
      <DescriptionField
        label={t('studentRequests.form.checkoutReason')}
        value={draft.description}
        onChange={(value) => update('description', value)}
        error={errors.description}
      />
    </div>
  )
}
function SupportFields({
  draft,
  errors,
  currentLocation,
  update,
}: {
  draft: StudentRequestDraft
  errors: FieldErrors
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
      throw e
    } finally {
      setIsUploading(false)
    }
  }
  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-app mb-1 block font-semibold">
          {t('studentRequests.form.subject')}
          <RequiredMark />
        </span>
        <input
          required
          aria-invalid={!!errors.title}
          maxLength={200}
          value={draft.title}
          onChange={(event) => update('title', event.target.value)}
          className={`border-app-border bg-surface-muted text-app focus-token w-full h-[var(--control-height)] rounded-[var(--control-radius)] border px-3 ${errors.title ? 'is-invalid' : ''}`}
        />
        <FieldError message={errors.title} />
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
          {t('studentRequests.form.priority')}
          <RequiredMark />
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
        error={errors.description}
      />
      <MultiFileUpload
        disabled={isUploading}
        maxFiles={Math.max(0, 5 - draft.attachmentIds.length)}
        accept="image/jpeg,image/png,image/webp"
        onUpload={handleFiles}
      />
      {draft.attachmentIds.length > 0 && (
        <p className="text-app-muted">
          {t('checkIn.imageCount', { count: draft.attachmentIds.length })}
        </p>
      )}
    </div>
  )
}
const TRANSFER_CHECKOUT_STATUS_CLASS: Record<string, string> = {
  pending: 'soft-warning',
  inspection_scheduled: 'soft-primary',
  inspected: 'soft-accent',
  awaiting_settlement: 'soft-accent',
  approved: 'soft-success',
  rejected: 'soft-danger',
  expired: 'bg-surface-muted text-app-muted',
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
  pricePreview,
  isLoadingPreview,
  onClose,
  onPayBill,
  onConfirmRepair,
}: {
  kind: StudentRequestKind
  data: RoomTransferRequest | RoomCheckoutRequest | SupportMaintenanceRequest | null
  isLoading: boolean
  locale: string
  pricePreview: RoomTransferPricePreview | null
  isLoadingPreview: boolean
  onClose: () => void
  onPayBill: (bill: Bill) => void
  onConfirmRepair: ConfirmRepairHandler
}) {
  const { t } = useTranslation()
  const dateTime = (value: string) => formatDateTime(new Date(value))
  const money = (value: number) => `${new Intl.NumberFormat(locale).format(value)} đ`
  const statusClass =
    kind === 'supportMaintenance'
      ? SUPPORT_STATUS_CLASS[data?.status ?? 'pending']
      : TRANSFER_CHECKOUT_STATUS_CLASS[data?.status ?? 'pending']
  const statusI18nNamespace =
    kind === 'roomTransfer'
      ? 'roomTransfer'
      : kind === 'roomCheckout'
        ? 'roomCheckout'
        : 'supportMaintenance'

  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className={`border-app-border bg-surface flex max-h-[90vh] w-full ${kind === 'supportMaintenance' ? 'max-w-4xl' : 'max-w-2xl'} flex-col overflow-hidden rounded-xl border shadow-2xl`}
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
          {isLoading && <SkeletonCard label={t('common.loading')} lines={7} />}
          {!isLoading && !data && (
            <p className="text-app-muted py-8 text-center">
              {t('studentRequests.detail.notFound')}
            </p>
          )}
          {!isLoading && data && kind === 'roomTransfer' && (
            <RoomTransferDetail
              request={data as RoomTransferRequest}
              locale={locale}
              dateTime={dateTime}
              money={money}
              pricePreview={pricePreview}
              isLoadingPreview={isLoadingPreview}
              onPayBill={onPayBill}
            />
          )}
          {!isLoading && data && kind === 'roomCheckout' && (
            <RoomCheckoutDetail
              request={data as RoomCheckoutRequest}
              locale={locale}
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
      {[...history].reverse().map((item, index) => (
        <div key={item.id} className="motion-rise flex gap-3" style={motionIndex(index)}>
          <span
            className={`motion-node-pop ${item.state === 'completed' ? 'bg-primary text-on-primary' : 'border-primary text-primary border'} mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full`}
          >
            {item.state === 'completed' && <Check size={10} />}
          </span>
          <div>
            <p className="text-app font-medium">{t(item.labelKey)}</p>
            {item.occurredAt && (
              <p className="text-app-muted mt-0.5">{dateTime(item.occurredAt)}</p>
            )}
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
  const { t } = useTranslation()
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
        {t('common.bedValue', { code: location.bed })} · {location.building}
      </p>
    </div>
  )
}

function AttachmentList({
  attachments,
}: {
  attachments: { id: string; name: string; kind: string; url?: string }[]
}) {
  const { t } = useTranslation()
  if (!attachments.length)
    return <p className="text-app-muted">{t('roomTransfer.details.noAttachments')}</p>
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {attachments.map((attachment) => (
        <FilePreviewLink
          key={attachment.id}
          href={attachment.url ?? '#'}
          fileName={attachment.name}
          className="border-app-border interactive-muted flex min-w-0 items-center gap-2 rounded-lg border p-2 text-left"
        >
          <span className={attachment.kind === 'document' ? 'soft-danger' : 'soft-primary'}>
            <span className="grid h-8 w-8 place-items-center rounded-lg">
              {attachment.kind === 'document' ? <FileText size={16} /> : <Image size={16} />}
            </span>
          </span>
          <span className="text-app min-w-0 flex-1 truncate font-medium">{attachment.name}</span>
        </FilePreviewLink>
      ))}
    </div>
  )
}

function AttachmentGallery({
  attachments,
}: {
  attachments: { id: string; name: string; kind: string; url?: string }[]
}) {
  const { t } = useTranslation()
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(null)

  if (!attachments.length)
    return <p className="text-app-muted">{t('roomTransfer.details.noAttachments')}</p>

  return (
    <>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {attachments.map((attachment) =>
          attachment.kind === 'image' && attachment.url ? (
            <button
              key={attachment.id}
              type="button"
              onClick={() => setPreview({ url: attachment.url!, name: attachment.name })}
              className="border-app-border interactive-muted aspect-square overflow-hidden rounded-lg border"
            >
              <img
                src={attachment.url}
                alt={attachment.name}
                className="h-full w-full object-cover"
              />
            </button>
          ) : (
            <FilePreviewLink
              key={attachment.id}
              href={attachment.url ?? '#'}
              fileName={attachment.name}
              className="border-app-border interactive-muted flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border p-2"
            >
              <FileText className="text-primary" size={20} />
              <span className="text-app w-full truncate text-center text-[11px]">
                {attachment.name}
              </span>
            </FilePreviewLink>
          ),
        )}
      </div>
      {preview && (
        <div
          className="mobile-overlay fixed inset-0 z-[60] flex items-center justify-center p-6"
          role="presentation"
          onMouseDown={() => setPreview(null)}
        >
          <img
            src={preview.url}
            alt={preview.name}
            className="max-h-full max-w-full rounded-lg object-contain"
          />
          <button
            type="button"
            onClick={() => setPreview(null)}
            aria-label={t('common.close')}
            className="absolute top-4 right-4 rounded-full bg-black/50 p-2 text-white"
          >
            <X size={20} />
          </button>
        </div>
      )}
    </>
  )
}

function BillRow({
  bill,
  money,
  onPayBill,
}: {
  bill: Bill
  money: (value: number) => string
  onPayBill: (bill: Bill) => void
}) {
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

function RoomTransferDetail({
  request,
  dateTime,
  money,
  pricePreview,
  isLoadingPreview,
  onPayBill,
}: {
  request: RoomTransferRequest
  locale: string
  dateTime: (value: string) => string
  money: (value: number) => string
  pricePreview: RoomTransferPricePreview | null
  isLoadingPreview: boolean
  onPayBill: (bill: Bill) => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <>
      {request.status === 'approved' && request.postTransferCheckInStatus === 'pending' && (
        <div className="soft-primary flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 leading-5">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t('roomTransfer.details.checkInRequiredTitle')}</p>
            <p>{t('roomTransfer.details.checkInRequiredDescription')}</p>
          </div>
          <Button onClick={() => void navigate(ROUTE_PATHS.studentCheckIn)}>
            {t('roomTransfer.details.goToCheckIn')}
          </Button>
        </div>
      )}
      {request.status === 'approved' && request.postTransferCheckInStatus === 'completed' && (
        <div className="soft-success rounded-lg p-3 leading-5">
          {t('roomTransfer.details.checkInCompletedNotice')}
        </div>
      )}
      {request.priceDifferenceAcknowledged && request.acknowledgedPriceDifference !== null && (
        <div className="soft-success rounded-lg p-3 leading-5">
          {t('roomTransfer.details.priceAcknowledgedStudent', {
            amount: money(Math.abs(request.acknowledgedPriceDifference)),
            kind: t(
              request.acknowledgedPriceDifference >= 0
                ? 'roomTransfer.details.priceAckExtra'
                : 'roomTransfer.details.priceAckRefund',
            ),
          })}
        </div>
      )}
      {request.status === 'awaiting_settlement' && (
        <div className="soft-accent rounded-lg p-3 leading-5">
          {t('roomTransfer.details.awaitingSettlementNotice', {
            date: request.settlementDueAt ? dateTime(request.settlementDueAt) : '—',
          })}
        </div>
      )}
      {request.status === 'expired' && (
        <div className="soft-danger rounded-lg p-3 leading-5">
          {t('roomTransfer.details.expiredNotice')}
        </div>
      )}
      {request.forcedCompletionNote && (
        <div className="soft-accent rounded-lg p-3 leading-5">
          <p className="font-semibold">{t('roomTransfer.details.forcedCompletion')}</p>
          <p className="mt-0.5">{request.forcedCompletionNote}</p>
        </div>
      )}
      {request.status === 'pending' && (
        <div className="soft-warning rounded-lg p-3 leading-5">
          {t('roomTransfer.details.pendingStudentNotice')}
        </div>
      )}
      {request.status === 'inspection_scheduled' && request.inspectionDate && (
        <div className="soft-primary rounded-lg p-3 leading-5">
          {t('roomTransfer.details.inspectionScheduledStudentNotice', {
            date: formatDate(new Date(`${request.inspectionDate}T00:00:00`)),
          })}
        </div>
      )}
      {request.status === 'inspected' && (
        <div className="soft-accent rounded-lg p-3 leading-5">
          {t('roomTransfer.details.inspectedStudentNotice')}
        </div>
      )}
      {isTransferAwaitingProcessing(request.status) && (isLoadingPreview || pricePreview) && (
        <DetailSection title={t('roomTransfer.details.pricePreviewTitle')}>
          {isLoadingPreview && !pricePreview ? (
            <div className="flex justify-center py-4">
              <span className="border-primary h-5 w-5 animate-spin rounded-full border-2 border-t-transparent" />
            </div>
          ) : (
            pricePreview && (
              <PriceDifferencePreview preview={pricePreview} money={money} audience="student" />
            )
          )}
        </DetailSection>
      )}
      <DetailSection title={t('roomTransfer.details.transferInfo')}>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <LocationCard
            label={t('roomTransfer.details.currentRoom')}
            location={request.currentLocation}
          />
          <ArrowRight className="text-primary" size={18} />
          <LocationCard
            label={t('roomTransfer.details.desiredRoom')}
            location={request.desiredLocation}
          />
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
      {request.settlementRequired && (
        <DetailSection title={t('roomTransfer.details.settlement')}>
          {request.settlementDueAt && (
            <p className="text-app-muted mb-2">
              {t('roomTransfer.details.settlementDueAt')}:{' '}
              <span className="text-app font-medium">{dateTime(request.settlementDueAt)}</span>
            </p>
          )}
          {request.settlementBills.length > 0 ? (
            <div className="space-y-2">
              {request.settlementBills.map((bill) => (
                <BillRow key={bill.id} bill={bill} money={money} onPayBill={onPayBill} />
              ))}
            </div>
          ) : (
            <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
              {request.priceDifferenceAmount !== null && request.priceDifferenceAmount > 0 && (
                <InfoRow
                  label={t('roomTransfer.details.priceDifferenceAmount')}
                  value={money(request.priceDifferenceAmount)}
                />
              )}
              {request.compensationAmount !== null && request.compensationAmount > 0 && (
                <InfoRow
                  label={t('roomTransfer.details.compensationAmount')}
                  value={money(request.compensationAmount)}
                />
              )}
            </div>
          )}
        </DetailSection>
      )}
      {request.refundAmount !== null && (
        <DetailSection title={t('roomTransfer.details.refund')}>
          <div className="border-app-border rounded-lg border p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-app-muted">{t('roomTransfer.details.refundAmount')}</p>
                <p className="text-app truncate text-lg font-semibold">
                  {money(request.refundAmount)}
                </p>
              </div>
              <span
                className={`${request.refundConfirmed ? 'soft-success' : 'soft-warning'} status-badge shrink-0`}
              >
                {t(
                  request.refundConfirmed
                    ? 'roomTransfer.details.refundStatusConfirmed'
                    : 'roomTransfer.details.refundStatusPending',
                )}
              </span>
            </div>
            {request.refundProofs.length > 0 && (
              <div className="border-app-border mt-2.5 space-y-2 border-t pt-2.5">
                <p className="text-app-muted">{t('roomTransfer.details.refundProofs')}</p>
                <AttachmentList attachments={request.refundProofs} />
              </div>
            )}
            {request.refundConfirmedAt && (
              <p className="border-app-border text-app-muted mt-2.5 border-t pt-2.5">
                {t('roomTransfer.details.refundConfirmedAtLabel')}{' '}
                {dateTime(request.refundConfirmedAt)}
              </p>
            )}
          </div>
        </DetailSection>
      )}
      <DetailSection title={t('roomTransfer.details.history')}>
        <HistoryTimeline history={request.history} dateTime={dateTime} />
      </DetailSection>
    </>
  )
}

function RoomCheckoutDetail({
  request,
  locale,
  dateTime,
  money,
  onPayBill,
}: {
  request: RoomCheckoutRequest
  locale: string
  dateTime: (value: string) => string
  money: (value: number) => string
  onPayBill: (bill: Bill) => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const date = formatDate(new Date(`${request.expectedCheckoutDate}T00:00:00`))
  return (
    <>
      {request.settlementMessage && (
        <div className="soft-warning flex flex-wrap items-center justify-between gap-3 rounded-lg p-3 leading-5">
          <p className="min-w-0 flex-1 font-semibold">{request.settlementMessage}</p>
          <Button
            onClick={() => void navigate(request.settlementActionPath ?? ROUTE_PATHS.studentDebts)}
          >
            {t('roomCheckout.details.payDebt')}
          </Button>
        </div>
      )}
      {request.status === 'pending' && (
        <div className="soft-warning rounded-lg p-3 leading-5">
          {t('roomCheckout.details.pendingStudentNotice')}
        </div>
      )}
      {request.status === 'inspection_scheduled' && request.inspectionDate && (
        <div className="soft-primary rounded-lg p-3 leading-5">
          {t('roomCheckout.details.inspectionScheduledStudentNotice', {
            date: formatDate(new Date(`${request.inspectionDate}T00:00:00`)),
          })}
        </div>
      )}
      {request.status === 'inspected' && (
        <div className="soft-accent rounded-lg p-3 leading-5">
          {t('roomCheckout.details.inspectedStudentNotice')}
        </div>
      )}
      {request.status === 'awaiting_settlement' && (
        <div className="soft-accent rounded-lg p-3 leading-5">
          {t('roomCheckout.details.awaitingSettlementStudentNotice')}
        </div>
      )}
      {request.status === 'approved' && request.vacatedAt === null && (
        <div className="soft-primary rounded-lg p-3 leading-5">
          {t('roomCheckout.details.approvedHoldingStudentNotice', { date })}
        </div>
      )}
      {request.status === 'approved' && request.vacatedAt !== null && (
        <div className="soft-success rounded-lg p-3 leading-5">
          {t('roomCheckout.details.vacatedStudentNotice')}
        </div>
      )}
      {request.forcedCompletionNote && (
        <div className="soft-accent rounded-lg p-3 leading-5">
          <p className="font-semibold">{t('roomCheckout.details.forcedCompletion')}</p>
          <p className="mt-0.5">{request.forcedCompletionNote}</p>
        </div>
      )}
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
              {t('common.bedValue', { code: request.bed })} · {request.building}
            </p>
          </div>
        </div>
      </DetailSection>
      <DetailSection title={t('roomCheckout.details.requestInfo')}>
        <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
          <InfoRow
            label={t('roomCheckout.details.expectedDate')}
            value={date}
            icon={<CalendarDays size={15} />}
          />
          <InfoRow
            label={t('roomCheckout.details.reason')}
            value={request.reason}
            icon={<FileText size={15} />}
          />
          <InfoRow
            label={t('roomCheckout.details.studentNote')}
            value={request.studentNote || '—'}
          />
        </div>
      </DetailSection>
      <DetailSection
        title={`${t('roomCheckout.details.attachments')} (${request.attachments.length})`}
      >
        <AttachmentList attachments={request.attachments} />
      </DetailSection>
      {(request.rentRefundAmount !== null ||
        (request.compensationAmount !== null && request.compensationAmount > 0) ||
        request.bills.length > 0) && (
        <DetailSection title={t('roomCheckout.details.settlement')}>
          <div className="space-y-2">
            <CheckoutRefundSummary
              request={request}
              money={money}
              dateTime={dateTime}
              locale={locale}
            />
            {request.compensationAmount !== null && request.compensationAmount > 0 && (
              <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
                <InfoRow
                  label={t('roomCheckout.details.compensationAmount')}
                  value={money(request.compensationAmount)}
                />
              </div>
            )}
            {request.bills.map((bill) => (
              <BillRow key={bill.id} bill={bill} money={money} onPayBill={onPayBill} />
            ))}
          </div>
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
  onPayBill,
  onConfirmRepair,
}: {
  request: SupportMaintenanceRequest
  dateTime: (value: string) => string
  money: (value: number) => string
  onPayBill: (bill: Bill) => void
  onConfirmRepair: ConfirmRepairHandler
}) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [showNotDoneForm, setShowNotDoneForm] = useState(false)
  const [feedbackNote, setFeedbackNote] = useState('')
  const [feedbackAttachments, setFeedbackAttachments] = useState<AttachmentRecord[]>([])
  const [isUploadingFeedback, setIsUploadingFeedback] = useState(false)
  const [expandedFeedback, setExpandedFeedback] = useState<Set<number>>(new Set())
  const toggleFeedback = (index: number) => {
    setExpandedFeedback((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }
  // Requests reopened before studentFeedbackHistory existed have no history rows — fall back to
  // the legacy "latest" snapshot fields so their feedback still shows up.
  const feedbackEntries: {
    result: 'done' | 'not_done' | null
    note: string | null
    attachments: RoomTransferAttachment[]
    occurredAt: string
  }[] =
    request.studentFeedbackHistory.length > 0
      ? request.studentFeedbackHistory
      : request.studentFeedbackNote || request.studentFeedbackAttachments.length > 0
        ? [
            {
              result: null,
              note: request.studentFeedbackNote,
              attachments: request.studentFeedbackAttachments,
              occurredAt: request.studentFeedbackAt ?? request.submittedAt,
            },
          ]
        : []

  const handleFeedbackFiles = async (files: File[]) => {
    if (!files.length) return
    setIsUploadingFeedback(true)
    try {
      const uploaded = await attachmentApi.uploadAll(files.slice(0, 5 - feedbackAttachments.length))
      setFeedbackAttachments((current) => [...current, ...uploaded])
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsUploadingFeedback(false)
    }
  }

  const cancelNotDoneForm = () => {
    setShowNotDoneForm(false)
    setFeedbackNote('')
    setFeedbackAttachments([])
  }

  const submitNotDone = () => {
    if (!feedbackNote.trim()) return
    onConfirmRepair('not_done', {
      note: feedbackNote.trim(),
      attachmentIds: feedbackAttachments.map((item) => item.id),
    })
    cancelNotDoneForm()
  }

  // costAmount/costResponsibility only reflect the latest repair round and can go back to
  // null/none after a cost-free re-repair, even though the bill from an earlier round still
  // exists — the bill itself is the source of truth for what was actually charged.
  const displayCostAmount = request.bill ? request.bill.amount : request.costAmount
  const displayCostResponsibility = request.bill ? 'student' : request.costResponsibility

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_260px]">
      <div className="min-w-0 space-y-4">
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
            <InfoRow
              label={t('supportMaintenance.details.description')}
              value={request.description}
            />
            <InfoRow
              label={t('supportMaintenance.details.priority')}
              value={t(`supportMaintenance.priority.${request.priority}`)}
            />
          </div>
        </DetailSection>
        <DetailSection
          title={`${t('supportMaintenance.details.attachments')} (${request.attachments.length})`}
        >
          <AttachmentGallery attachments={request.attachments} />
        </DetailSection>
        {(request.costAmount !== null ||
          request.bill !== null ||
          request.status === 'repaired' ||
          request.status === 'completed') && (
          <DetailSection title={t('supportMaintenance.details.costInfo')}>
            <div className="border-app-border divide-app-border divide-y overflow-hidden rounded-lg border">
              <InfoRow
                label={t('supportMaintenance.details.costAmount')}
                value={
                  displayCostAmount
                    ? money(displayCostAmount)
                    : t('supportMaintenance.details.noCost')
                }
              />
              {displayCostResponsibility && (
                <InfoRow
                  label={t('supportMaintenance.details.costResponsibility')}
                  value={t(`supportMaintenance.costResponsibility.${displayCostResponsibility}`)}
                />
              )}
              {request.billId && (
                <InfoRow label={t('supportMaintenance.details.billId')} value={request.billId} />
              )}
              {request.bill && (
                <div className="flex items-center justify-between gap-3 p-3">
                  <span className="text-app-muted">
                    {t('supportMaintenance.details.billStatus')}
                  </span>
                  <span className={`${BILL_STATUS_CLASS[request.bill.status]} status-badge`}>
                    {t(`bills.status.${request.bill.status}`)}
                  </span>
                </div>
              )}
            </div>
            {request.bill &&
              (request.bill.status === 'pending' || request.bill.status === 'failed') && (
                <Button onClick={() => onPayBill(request.bill!)} className="mt-2 w-full">
                  <span className="flex items-center justify-center gap-2">
                    <Wallet size={15} /> {t('bills.pay')}
                  </span>
                </Button>
              )}
          </DetailSection>
        )}
        {(feedbackEntries.length > 0 || request.reopenCount > 0) && (
          <DetailSection title={t('supportMaintenance.details.studentFeedback')}>
            <div className="space-y-2">
              <p className="text-app-muted">
                {t('supportMaintenance.details.reopenCount', { count: request.reopenCount })}
              </p>
              {feedbackEntries.map((item, index) => {
                const isExpanded = expandedFeedback.has(index)
                return (
                  <div
                    key={`${item.occurredAt}-${index}`}
                    className="border-app-border bg-surface-muted overflow-hidden rounded-lg border"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFeedback(index)}
                      aria-expanded={isExpanded}
                      className="flex w-full items-center justify-between gap-3 p-3 text-left"
                    >
                      <span className="flex items-center gap-3">
                        {item.result ? (
                          <span
                            className={`status-badge ${item.result === 'done' ? 'soft-success' : 'soft-warning'}`}
                          >
                            {t(
                              item.result === 'done'
                                ? 'studentRequests.detail.done'
                                : 'studentRequests.detail.notDone',
                            )}
                          </span>
                        ) : (
                          <span className="status-badge soft-secondary">
                            {t('supportMaintenance.details.feedbackGeneric')}
                          </span>
                        )}
                        <span className="text-app-muted">{dateTime(item.occurredAt)}</span>
                      </span>
                      <ChevronDown
                        size={16}
                        className={`text-app-muted shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isExpanded && (
                      <div className="border-app-border space-y-3 border-t p-3">
                        {item.note && (
                          <div>
                            <p className="text-app-muted mb-1 text-[12px] font-semibold">
                              {t('supportMaintenance.details.feedbackReason')}
                            </p>
                            <p className="text-app">{item.note}</p>
                          </div>
                        )}
                        {item.attachments.length > 0 && (
                          <div>
                            <p className="text-app-muted mb-1 text-[12px] font-semibold">
                              {t('supportMaintenance.details.feedbackImages')}
                            </p>
                            <AttachmentGallery attachments={item.attachments} />
                          </div>
                        )}
                        {!item.note && item.attachments.length === 0 && (
                          <p className="text-app-muted">
                            {t('supportMaintenance.details.noFeedbackDetail')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </DetailSection>
        )}
        {request.status === 'repaired' && (
          <DetailSection title={t('studentRequests.detail.confirmRepairTitle')}>
            {!showNotDoneForm ? (
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setShowNotDoneForm(true)}>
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
            ) : (
              <div className="space-y-3">
                <textarea
                  required
                  value={feedbackNote}
                  onChange={(event) => setFeedbackNote(event.target.value)}
                  placeholder={t('studentRequests.detail.notDoneReasonPlaceholder')}
                  rows={3}
                  className="border-app-border bg-surface text-app focus-token w-full resize-none rounded-lg border p-3"
                />
                <label className="border-primary text-primary flex cursor-pointer items-center gap-2 rounded-lg border border-dashed px-4 py-3 font-semibold">
                  <Upload size={16} />
                  {isUploadingFeedback
                    ? t('common.loading', { defaultValue: 'Đang tải...' })
                    : t('studentRequests.form.addImages')}
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    multiple
                    disabled={isUploadingFeedback || feedbackAttachments.length >= 5}
                    className="hidden"
                    onChange={(event) =>
                      void handleFeedbackFiles(Array.from(event.target.files ?? []))
                    }
                  />
                </label>
                {feedbackAttachments.length > 0 && (
                  <div>
                    <p className="text-app-muted mb-1">
                      {t('checkIn.imageCount', { count: feedbackAttachments.length })}
                    </p>
                    <AttachmentGallery attachments={feedbackAttachments} />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" onClick={cancelNotDoneForm}>
                    {t('common.cancel')}
                  </Button>
                  <Button
                    onClick={submitNotDone}
                    disabled={!feedbackNote.trim() || isUploadingFeedback}
                  >
                    {t('studentRequests.detail.submitFeedback')}
                  </Button>
                </div>
              </div>
            )}
          </DetailSection>
        )}
      </div>
      <div className="md:border-app-border min-w-0 md:border-l md:pl-4">
        <DetailSection title={t('supportMaintenance.details.history')}>
          <HistoryTimeline history={request.history} dateTime={dateTime} />
        </DetailSection>
      </div>
    </div>
  )
}
