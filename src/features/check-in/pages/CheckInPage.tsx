import { StudentSectionHeader } from '../../../common/layouts/student-portal/StudentSectionHeader'
import {
  ArrowLeftRight,
  BedDouble,
  Check,
  ClipboardCheck,
  Droplets,
  FileBadge,
  FileLock2,
  Home,
  ImagePlus,
  Info,
  X,
  Zap,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import { Button, Dropdown, RoomTransferRequestModal } from '../../../common/components'
import { PageSkeleton, Skeleton, SkeletonPanel } from '../../../common/components/Motion'
import { MultiFileUpload } from '../../../common/components/MultiFileUpload/MultiFileUpload'
import { getErrorMessage } from '../../../common/services/interceptor'
import type {
  AttachmentRecord,
  RegistrationRecord,
  ResidencyRecordResponse,
  RoomTransferFormDraft,
} from '../../../common/types'
import type {
  CheckInPreviousLocation,
  CheckInRecord,
  CheckInRoomTransferRequest,
  HandoverAsset,
} from '../../../common/types/check-in.type'
import { attachmentApi } from '../../attachments/api/attachment.api'
import {
  getPendingCheckIn,
  submitCheckIn,
  submitCheckInRoomTransfer,
  updateAssetEvaluation,
} from '../api/check-in.api'
import { AssetChecklist } from '../components/AssetChecklist'
import { CheckInOverviewSkeleton } from '../components/CheckInOverviewSkeleton'
import { CheckInStatusOverview } from '../components/CheckInStatusOverview'
import { CheckInSuccessIcon } from '../components/CheckInSuccessIcon'
import { overviewStateOf, readLastCheckInView, saveLastCheckInView } from '../utils/check-in-view'
import { DepartureBlockers } from '../../student-requests/components/DepartureBlockers'
import {
  isDepartureNotReady,
  useDepartureCheck,
} from '../../student-requests/hooks/useDepartureCheck'
import { registrationApi } from '../../dormitory-registration/api/registration.api'
import { residencyRecordApi } from '../../records/api/residency-record.api'
import { formatDate, formatDateTime } from '../../../common/utils/date'
import { formatYmd } from '../../../common/utils/stayTerm'
import { RequiredMark } from '../../../common/components/RequiredMark'

/** Số ảnh minh chứng tối đa cho một tài sản báo sự cố (= giới hạn 1 lần tải batch). */
const MAX_EVIDENCE = 10

export function CheckInPage() {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const navigate = useNavigate()
  const [record, setRecord] = useState<CheckInRecord | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasSignature, setHasSignature] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [reportAssetId, setReportAssetId] = useState<string | null>(null)
  const [reportType, setReportType] = useState('damaged')
  const [reportNote, setReportNote] = useState('')
  const [reportEvidence, setReportEvidence] = useState<AttachmentRecord[]>([])
  const [isUploadingEvidence, setIsUploadingEvidence] = useState(false)
  const [savingAssetId, setSavingAssetId] = useState<string | null>(null)
  const [completed, setCompleted] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [isTransferring, setIsTransferring] = useState(false)
  const departure = useDepartureCheck(transferOpen)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'

  // Không có biên bản chờ: dùng hồ sơ lưu trú và đơn đăng ký để biết đã nhận phòng hay chưa đăng ký.
  const [residency, setResidency] = useState<ResidencyRecordResponse | null>(null)
  const [registration, setRegistration] = useState<RegistrationRecord | null>(null)

  const [lastView] = useState(readLastCheckInView)

  useEffect(() => {
    const load = async () => {
      try {
        const pending = await getPendingCheckIn()
        setRecord(pending)
        if (pending) saveLastCheckInView('pending')
        else {
          // Thiếu quyền xem một trong hai thì coi như không có, không chặn màn hình.
          const [active, mine] = await Promise.all([
            residencyRecordApi.getMine().catch(() => null),
            registrationApi.getMine().catch(() => null),
          ])
          setResidency(active)
          setRegistration(mine)
          saveLastCheckInView(overviewStateOf(active, mine))
        }
      } catch (e) {
        notify(getErrorMessage(e), 'error')
      } finally {
        setIsLoading(false)
      }
    }
    void load()
  }, [notify])

  // Khung chờ theo màn đã hiện ở lần trước để khớp giao diện sắp hiện (không biết trước khi có dữ liệu).
  if (isLoading)
    return lastView === 'pending' ? (
      <CheckInSkeleton />
    ) : (
      <CheckInOverviewSkeleton view={lastView} />
    )
  if (!record) return <CheckInStatusOverview residency={residency} registration={registration} />

  const locked = Boolean(record.lockedAt)
  // Đơn theo kỳ: chỉ được kiểm tra tài sản và gửi biên bản từ ngày bắt đầu ở (khi giường đã bàn giao).
  const notStarted = !locked && record.canSubmit === false
  const selectedAsset = record.assets.find((asset) => asset.id === reportAssetId) ?? null
  const allChecked = record.assets.every((asset) => asset.status !== 'unchecked')
  const issueCount = record.assets.filter((asset) => asset.status === 'issue').length

  const markOk = async (assetId: string) => {
    setSavingAssetId(assetId)
    try {
      const updated = await updateAssetEvaluation(record.id, assetId, { status: 'ok' })
      setRecord(updated)
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setSavingAssetId(null)
    }
  }
  const openReport = (asset: HandoverAsset) => {
    setReportAssetId(asset.id)
    setReportType(asset.issueType ?? 'damaged')
    setReportNote(asset.note ?? '')
    setReportEvidence(asset.evidence ?? [])
  }
  // Tải nhiều ảnh một lần qua /attachments/batch (xử lý bất đồng bộ ở server). Lỗi thì ném ra để
  // MultiFileUpload giữ nguyên các tệp đã chọn cho lần thử lại, ảnh đã tải xong không tải lại.
  const handleEvidenceFiles = async (files: File[]) => {
    const remaining = MAX_EVIDENCE - reportEvidence.length
    if (remaining <= 0 || !files.length) return
    setIsUploadingEvidence(true)
    try {
      const uploaded = await attachmentApi.uploadAll(files.slice(0, remaining))
      setReportEvidence((current) => [...current, ...uploaded])
    } catch (e) {
      notify(getErrorMessage(e), 'error')
      throw new Error(getErrorMessage(e), { cause: e })
    } finally {
      setIsUploadingEvidence(false)
    }
  }
  const handleRemoveEvidence = (id: string) => {
    setReportEvidence((current) => current.filter((item) => item.id !== id))
  }
  const saveReport = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedAsset || !reportNote.trim()) {
      notify(t('checkIn.issueRequired'), 'warning')
      return
    }
    setSavingAssetId(selectedAsset.id)
    try {
      const updated = await updateAssetEvaluation(record.id, selectedAsset.id, {
        status: 'issue',
        issueType: reportType,
        note: reportNote,
        evidenceAttachmentIds: reportEvidence.map((item) => item.id),
      })
      setRecord(updated)
      setReportAssetId(null)
      notify(t('checkIn.reportSaved'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setSavingAssetId(null)
    }
  }
  const handleSubmit = async () => {
    if (!allChecked || !hasSignature) {
      notify(t('checkIn.requireAllChecked'), 'warning')
      return
    }
    setIsSubmitting(true)
    try {
      const result = await submitCheckIn({ recordId: record.id, hasSignature })
      setRecord({
        ...record,
        status: 'completed',
        hasSignature: true,
        actualCheckInDate: result.completedAt,
        lockedAt: result.completedAt,
        maintenanceRequests: result.maintenanceRequests,
      })
      setCompleted(true)
      notify(t('checkIn.successAlert'), 'success')
    } catch (e) {
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsSubmitting(false)
    }
  }
  // Phòng có sự cố khi nhận phòng thì sinh viên được gửi yêu cầu chuyển phòng
  // theo đúng luồng chuyển phòng đang dùng trong hệ thống. Ngay khi yêu cầu được
  // tạo, biên bản bị khoá luôn nên phải cập nhật lockedAt để ẩn thao tác chỉnh sửa/submit.
  const handleTransferSubmit = async (draft: RoomTransferFormDraft) => {
    if (!draft.description.trim() || !draft.desiredRoomId || !draft.desiredBedId) {
      notify(t('studentRequests.messages.required'), 'warning')
      return
    }
    setIsTransferring(true)
    try {
      const result = await submitCheckInRoomTransfer(record.id, draft)
      setRecord((current) =>
        current
          ? {
              ...current,
              roomTransferRequest: result.request,
              lockedAt: current.lockedAt ?? new Date().toISOString(),
            }
          : current,
      )
      setTransferOpen(false)
      notify(t('checkIn.transferCreated', { id: result.request.id }), 'success')
    } catch (e) {
      if (isDepartureNotReady(e)) void departure.reload()
      notify(getErrorMessage(e), 'error')
    } finally {
      setIsTransferring(false)
    }
  }
  const openTransfer = () => {
    setCompleted(false)
    setTransferOpen(true)
  }

  return (
    <div className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="shrink-0">
        <StudentSectionHeader itemId="check-in" title={t('checkIn.title')} />
      </header>
      {record.checkInType === 'room_transfer' && (
        <TransferOriginBanner
          previous={record.previousLocation}
          current={`${record.building} · ${record.roomCode} · ${record.bedCode}`}
        />
      )}
      <Stepper completed={locked} />
      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(650px,1fr)_370px]">
        <div className="app-scrollbar min-h-[540px] overflow-y-auto xl:min-h-0">
          <AssetChecklist
            assets={record.assets}
            locked={locked || notStarted}
            savingAssetId={savingAssetId}
            onMarkOk={(id) => void markOk(id)}
            onReport={openReport}
          />
        </div>
        <aside className="app-scrollbar min-h-[480px] space-y-3 overflow-y-auto xl:min-h-0">
          <RoomSummary record={record} locale={locale} />
          <MeterSummary record={record} />
          <section className="border-app-border bg-surface rounded-xl border p-4">
            <h2 className="text-app text-sm font-semibold">
              {locked ? t('checkIn.handoverLocked') : t('checkIn.confirmTitle')}
            </h2>
            {locked ? (
              <div className="mt-3 space-y-3">
                <div className="soft-success flex items-start gap-2 rounded-lg p-3">
                  <FileLock2 size={17} className="mt-0.5 shrink-0" />
                  <p>
                    {t(
                      record.status === 'completed'
                        ? 'checkIn.lockedDescription'
                        : 'checkIn.lockedByTransferDescription',
                      {
                        date: formatDateTime(new Date(record.lockedAt!)),
                      },
                    )}
                  </p>
                </div>
                {record.maintenanceRequests?.length ? (
                  <div className="soft-warning rounded-lg p-3">
                    <p className="font-semibold">
                      {t('checkIn.generatedRequests', { count: record.maintenanceRequests.length })}
                    </p>
                    <ul className="mt-2 space-y-1">
                      {record.maintenanceRequests.map((request) => (
                        <li key={request.id}>
                          {request.id} · {request.assetName}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : notStarted ? (
              <div className="soft-warning mt-3 flex items-start gap-2 rounded-lg p-3">
                <Info className="mt-0.5 shrink-0" size={16} />
                <p>
                  {record.bedHandoverPending
                    ? t('checkIn.handoverPending')
                    : t('checkIn.notStarted', {
                        date: formatYmd(record.availableFrom ?? record.expectedCheckInDate),
                      })}
                </p>
              </div>
            ) : (
              <>
                <label className="mt-3 flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={hasSignature}
                    onChange={(event) => setHasSignature(event.target.checked)}
                    className="accent-primary mt-0.5 h-4 w-4"
                  />
                  <span className="text-app leading-5">{t('checkIn.confirmSignature')}</span>
                </label>
                <div className="soft-danger mt-3 flex gap-2 rounded-lg p-3">
                  <Info className="mt-0.5 shrink-0" size={16} />
                  <p>{t('checkIn.lockWarning')}</p>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting || !allChecked || !hasSignature}
                  onClick={() => void handleSubmit()}
                  className="bg-primary text-on-primary mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ClipboardCheck size={17} />
                  {isSubmitting ? t('checkIn.submitting') : t('checkIn.submitBtn')}
                </button>
                <p className="text-app-muted mt-2 text-center">
                  {t('checkIn.summary', {
                    checked: record.assets.filter((asset) => asset.status !== 'unchecked').length,
                    total: record.assets.length,
                    issues: issueCount,
                  })}
                </p>
              </>
            )}
          </section>
          {issueCount > 0 && (
            <TransferCard
              issueCount={issueCount}
              request={record.roomTransferRequest}
              locale={locale}
              onOpen={openTransfer}
              onViewRequests={() => void navigate(ROUTE_PATHS.studentRequests)}
            />
          )}
        </aside>
      </div>

      {selectedAsset && (
        <IssueModal
          asset={selectedAsset}
          type={reportType}
          note={reportNote}
          evidence={reportEvidence}
          isUploading={isUploadingEvidence}
          isSaving={savingAssetId === selectedAsset.id}
          onTypeChange={setReportType}
          onNoteChange={setReportNote}
          onFilesSelected={handleEvidenceFiles}
          onRemoveEvidence={handleRemoveEvidence}
          onClose={() => setReportAssetId(null)}
          onSubmit={(event) => void saveReport(event)}
        />
      )}
      {completed && (
        <SuccessModal
          issueCount={issueCount}
          canTransfer={issueCount > 0 && !record.roomTransferRequest}
          onClose={() => setCompleted(false)}
          onTransfer={openTransfer}
          onViewResidencyRecord={() => void navigate(ROUTE_PATHS.studentResidencyRecord)}
          onHome={() => void navigate(ROUTE_PATHS.studentHome)}
        />
      )}
      {transferOpen && (
        <RoomTransferRequestModal
          currentLocation={{
            building: record.building,
            room: record.roomCode,
            bed: record.bedCode,
          }}
          isSubmitting={isTransferring || departure.isChecking}
          blocker={
            departure.blockers ? (
              <DepartureBlockers
                check={departure.blockers}
                isLoading={departure.isLoading}
                onReload={() => void departure.reload()}
                onClose={() => setTransferOpen(false)}
              />
            ) : undefined
          }
          onClose={() => setTransferOpen(false)}
          onSubmit={(draft) => void handleTransferSubmit(draft)}
        />
      )}
    </div>
  )
}

/** Biên bản sinh ra sau khi chuyển phòng hoàn tất — nhắc sinh viên đây là bước nhận phòng mới. */
function TransferOriginBanner({
  previous,
  current,
}: {
  previous?: CheckInPreviousLocation
  current: string
}) {
  const { t } = useTranslation()
  const previousText = previous
    ? [previous.building, previous.room, previous.bed].filter(Boolean).join(' · ')
    : ''
  return (
    <div className="soft-primary flex shrink-0 items-start gap-2 rounded-xl p-3">
      <ArrowLeftRight size={17} className="mt-0.5 shrink-0" />
      <div className="leading-5">
        <p className="font-semibold">{t('checkIn.afterTransferTitle')}</p>
        <p>
          {previousText
            ? t('checkIn.afterTransferDescription', { from: previousText, to: current })
            : t('checkIn.afterTransferDescriptionNoOrigin', { to: current })}
        </p>
      </div>
    </div>
  )
}

/** Khung chờ toàn trang nhận phòng: bước, danh sách tài sản, thông tin phòng, chỉ số và ký xác nhận. */
function CheckInSkeleton() {
  const { t } = useTranslation()
  return (
    <PageSkeleton className="app-scrollbar flex h-full min-h-0 flex-col gap-3 overflow-y-auto text-[13px] xl:overflow-hidden">
      <header className="shrink-0">
        <StudentSectionHeader itemId="check-in" title={t('checkIn.title')} />
      </header>
      <div className="border-app-border bg-surface hidden shrink-0 items-center rounded-xl border px-32 py-3 md:flex">
        {[0, 1, 2].map((index) => (
          <div key={index} className="contents">
            <div className="flex shrink-0 items-center gap-2">
              <Skeleton className="h-7 w-7 rounded-full" />
              <div className="space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
            {index < 2 && <span className="bg-app-border mx-4 h-px min-w-5 flex-1" />}
          </div>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 gap-3 xl:grid-cols-[minmax(650px,1fr)_370px]">
        <div className="border-app-border bg-surface flex min-h-[540px] flex-col overflow-hidden rounded-xl border xl:min-h-0">
          <div className="border-app-border flex h-12 shrink-0 items-center justify-between border-b px-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3.5 w-20" />
          </div>
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="border-app-border flex items-center gap-3 border-b px-4 py-3">
              <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-8 w-20 rounded-lg" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          ))}
        </div>
        <aside className="min-h-[480px] space-y-3 xl:min-h-0">
          <SkeletonPanel lines={4} />
          <SkeletonPanel lines={2} />
          <div className="border-app-border bg-surface space-y-3 rounded-xl border p-4">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-32 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </aside>
      </div>
    </PageSkeleton>
  )
}

function Stepper({ completed }: { completed: boolean }) {
  const { t } = useTranslation()
  const steps = ['inspect', 'confirm', 'complete'] as const
  return (
    <div className="border-app-border bg-surface hidden shrink-0 items-center rounded-xl border px-32 py-3 md:flex">
      {steps.map((step, index) => (
        <div key={step} className="contents">
          <div className="flex shrink-0 items-center">
            <span
              className={`${completed || index === 0 ? 'bg-primary text-on-primary' : 'bg-surface-muted text-app-muted'} grid h-7 w-7 shrink-0 place-items-center rounded-full font-semibold`}
            >
              {completed && index < 2 ? <Check size={14} /> : index + 1}
            </span>
            <div className="ml-2">
              <p className="text-app font-semibold">{t(`checkIn.steps.${step}`)}</p>
              <p className="text-app-muted">{t(`checkIn.steps.${step}Hint`)}</p>
            </div>
          </div>
          {index < steps.length - 1 && <span className="bg-app-border mx-4 h-px min-w-5 flex-1" />}
        </div>
      ))}
    </div>
  )
}

function RoomSummary({ record }: { record: CheckInRecord; locale?: string }) {
  const { t } = useTranslation()
  const fields = [
    ['building', record.building],
    ['floor', record.floor],
    ['room', record.roomCode],
    ['bed', record.bedCode],
    ['roomType', record.roomType],
    ['checkInDate', formatDate(new Date(record.stayStartDate))],
  ]
  return (
    <section className="border-app-border bg-surface rounded-xl border p-4">
      <h2 className="text-app text-sm font-semibold">{t('checkIn.roomInformation')}</h2>
      <div className="bg-surface-muted mt-3 grid h-24 place-items-center rounded-lg">
        <BedDouble className="text-primary" size={36} />
        <span className="sr-only">{t('checkIn.roomImage')}</span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        {fields.map(([key, value]) => (
          <div key={key}>
            <dt className="text-app-muted">{t(`checkIn.${key}`)}</dt>
            <dd className="text-app font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function MeterSummary({ record }: { record: CheckInRecord }) {
  const { t } = useTranslation()
  return (
    <section className="border-app-border bg-surface rounded-xl border p-4">
      <h2 className="text-app text-sm font-semibold">{t('checkIn.initialMeters')}</h2>
      <p className="text-app-muted mt-1">{t('checkIn.initialMetersDesc')}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <Meter
          icon={<Zap size={17} />}
          tone="soft-warning"
          label={`${t('checkIn.electricity')} (kWh)`}
          value={record.initialElectricity}
        />
        <Meter
          icon={<Droplets size={17} />}
          tone="soft-primary"
          label={`${t('checkIn.water')} (m³)`}
          value={record.initialWater}
        />
      </div>
    </section>
  )
}
function Meter({
  icon,
  tone,
  label,
  value,
}: {
  icon: React.ReactNode
  tone: string
  label: string
  value: number
}) {
  const { i18n } = useTranslation()
  return (
    <div className="border-app-border bg-surface-muted flex items-center gap-2 rounded-lg border p-3">
      <span className={`${tone} grid h-8 w-8 place-items-center rounded-full`}>{icon}</span>
      <div>
        <p className="text-app-muted">{label}</p>
        <strong className="text-app text-sm">
          {/* Chỉ số công tơ có số lẻ (kWh, m³): hiện tối đa 1 chữ số thập phân theo ngôn ngữ đang chọn. */}
          {new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(value)}
        </strong>
      </div>
    </div>
  )
}

function IssueModal({
  asset,
  type,
  note,
  evidence,
  isUploading,
  isSaving,
  onTypeChange,
  onNoteChange,
  onFilesSelected,
  onRemoveEvidence,
  onClose,
  onSubmit,
}: {
  asset: HandoverAsset
  type: string
  note: string
  evidence: AttachmentRecord[]
  isUploading: boolean
  isSaving: boolean
  onTypeChange: (value: string) => void
  onNoteChange: (value: string) => void
  onFilesSelected: (files: File[]) => Promise<void>
  onRemoveEvidence: (id: string) => void
  onClose: () => void
  onSubmit: (event: FormEvent) => void
}) {
  const { t } = useTranslation()
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null)
  return (
    <div
      className="mobile-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      onMouseDown={onClose}
    >
      <form
        onSubmit={onSubmit}
        onMouseDown={(event) => event.stopPropagation()}
        className="border-app-border bg-surface w-full max-w-md overflow-hidden rounded-xl border shadow-2xl"
      >
        <ModalHeader
          title={asset.status === 'issue' ? t('checkIn.editReport') : t('checkIn.reportIssue')}
          onClose={onClose}
        />
        <div className="space-y-4 p-5">
          <ReadOnly label={t('checkIn.asset')} value={asset.name} />
          <label className="block">
            <span className="text-app mb-1 block font-semibold">
              {t('checkIn.issueCondition')}
              <RequiredMark />
            </span>
            <Dropdown
              value={type}
              onChange={onTypeChange}
              options={['damaged', 'missing', 'notWorking', 'abnormal'].map((value) => ({
                value,
                label: t(`checkIn.issueTypes.${value}`),
              }))}
            />
          </label>
          <label className="block">
            <span className="text-app mb-1 block font-semibold">
              {t('checkIn.issueDescriptionLabel')}
              <RequiredMark />
            </span>
            <textarea
              required
              maxLength={500}
              rows={4}
              value={note}
              onChange={(event) => onNoteChange(event.target.value)}
              placeholder={t('checkIn.issuePlaceholder')}
              className="border-app-border bg-surface-muted text-app focus-token w-full resize-none rounded-lg border p-3"
            />
            <span className="text-app-muted mt-1 block text-right">{note.length}/500</span>
          </label>
          <div>
            <span className="text-app mb-1 flex items-center gap-1.5 font-semibold">
              <ImagePlus size={15} />
              {t('checkIn.uploadEvidence')} ({evidence.length}/{MAX_EVIDENCE})
            </span>
            <MultiFileUpload
              disabled={isUploading || evidence.length >= MAX_EVIDENCE}
              maxFiles={MAX_EVIDENCE - evidence.length}
              accept="image/jpeg,image/png,image/webp"
              onUpload={onFilesSelected}
            />
          </div>
          {evidence.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {evidence.map((item) => (
                <div key={item.id} className="group relative aspect-square">
                  <button
                    type="button"
                    onClick={() => setPreviewImage({ url: item.url, name: item.name })}
                    className="border-app-border interactive-muted h-full w-full overflow-hidden rounded-lg border"
                  >
                    <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveEvidence(item.id)}
                    aria-label={t('common.delete')}
                    className="absolute top-1 right-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        {previewImage && (
          <div
            className="mobile-overlay fixed inset-0 z-[60] flex items-center justify-center p-6"
            onMouseDown={() => setPreviewImage(null)}
          >
            <img
              src={previewImage.url}
              alt={previewImage.name}
              className="max-h-full max-w-full rounded-lg object-contain"
            />
            <button
              type="button"
              onClick={() => setPreviewImage(null)}
              aria-label={t('common.close')}
              className="absolute top-4 right-4 rounded-full bg-black/50 p-2 text-white"
            >
              <X size={20} />
            </button>
          </div>
        )}
        <div className="border-app-border flex justify-end gap-2 border-t p-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={isSaving || isUploading}>
            {asset.status === 'issue' ? t('checkIn.updateReport') : t('checkIn.saveReport')}
          </Button>
        </div>
      </form>
    </div>
  )
}

/**
 * Khi biên bản nhận phòng có ít nhất một sự cố được báo cáo, sinh viên được mở
 * luồng chuyển phòng ngay tại đây thay vì phải sang trang "Yêu cầu của tôi".
 */
function TransferCard({
  issueCount,
  request,
  onOpen,
  onViewRequests,
}: {
  issueCount: number
  request?: CheckInRoomTransferRequest
  locale: string
  onOpen: () => void
  onViewRequests: () => void
}) {
  const { t } = useTranslation()
  return (
    <section className="border-app-border bg-surface rounded-xl border p-4">
      <h2 className="text-app text-sm font-semibold">{t('checkIn.transferTitle')}</h2>
      {request ? (
        <div className="mt-3 space-y-3">
          <div className="soft-success rounded-lg p-3">
            <p className="font-semibold">{t('checkIn.transferSubmitted', { id: request.id })}</p>
            <p className="mt-1">
              {t('checkIn.transferDesired', {
                building: request.desiredBuilding,
                room: request.desiredRoom,
                bed: request.desiredBed,
              })}
            </p>
            <p className="mt-1">
              {t('checkIn.transferSubmittedAt', {
                date: formatDateTime(new Date(request.submittedAt)),
              })}
            </p>
          </div>
          <Button variant="secondary" className="w-full" onClick={onViewRequests}>
            <span className="flex items-center justify-center gap-1">
              <ArrowLeftRight size={15} />
              {t('checkIn.viewTransferRequest')}
            </span>
          </Button>
        </div>
      ) : (
        <>
          <p className="text-app-muted mt-1">{t('checkIn.transferHint', { count: issueCount })}</p>
          <button
            type="button"
            onClick={onOpen}
            className="border-primary text-primary mt-3 flex w-full items-center justify-center gap-2 rounded-lg border py-2.5 font-semibold"
          >
            <ArrowLeftRight size={17} />
            {t('checkIn.requestTransfer')}
          </button>
        </>
      )}
    </section>
  )
}

function SuccessModal({
  issueCount,
  canTransfer,
  onClose,
  onTransfer,
  onViewResidencyRecord,
  onHome,
}: {
  issueCount: number
  canTransfer: boolean
  onClose: () => void
  onTransfer: () => void
  onViewResidencyRecord: () => void
  onHome: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="mobile-overlay fixed inset-0 z-50 grid place-items-center p-4">
      <div className="border-app-border bg-surface w-full max-w-md rounded-xl border p-5 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="text-app-muted interactive-muted ml-auto grid h-8 w-8 place-items-center rounded-lg"
        >
          <X size={18} />
        </button>
        <CheckInSuccessIcon />
        <h2 className="text-app mt-4 text-[18px] font-semibold">{t('checkIn.successTitle')}</h2>
        <p className="text-app-muted mt-2 leading-5">
          {t('checkIn.successDescription', { count: issueCount })}
        </p>
        {canTransfer && (
          <button
            type="button"
            onClick={onTransfer}
            className="border-primary text-primary mt-4 flex w-full items-center justify-center gap-2 rounded-lg border py-2.5 font-semibold"
          >
            <ArrowLeftRight size={17} />
            {t('checkIn.requestTransfer')}
          </button>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onViewResidencyRecord}>
            <span className="flex items-center justify-center gap-1">
              <FileBadge size={15} />
              {t('checkIn.viewResidencyRecord')}
            </span>
          </Button>
          <Button onClick={onHome}>
            <span className="flex items-center justify-center gap-1">
              <Home size={15} />
              {t('checkIn.backHome')}
            </span>
          </Button>
        </div>
      </div>
    </div>
  )
}
function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="border-app-border flex items-center justify-between border-b px-5 py-4">
      <h2 className="text-app text-[18px] font-semibold">{title}</h2>
      <button
        type="button"
        onClick={onClose}
        aria-label={t('common.close')}
        className="text-app-muted interactive-muted rounded-lg p-1"
      >
        <X size={18} />
      </button>
    </div>
  )
}
function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-app-muted mb-1 block">{label}</span>
      <div className="border-app-border bg-surface-muted text-app rounded-lg border p-2.5 font-medium">
        {value}
      </div>
    </div>
  )
}
