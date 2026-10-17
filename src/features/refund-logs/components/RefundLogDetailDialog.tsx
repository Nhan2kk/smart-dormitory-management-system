import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { FileText, HandCoins } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useAppStore } from '../../../app/store'
import { getErrorMessage } from '../../../common/services/interceptor'
import { localizeSystemText } from '../../../common/utils/system-text'
import { DialogShell } from '../../room-utilities/components/RoomUtilityDialogs'
import { refundLogApi, type RefundLogDetail, type RefundLogItem } from '../api/refund-log.api'
import { formatRefundMoney, formatRefundTime, refundParts } from '../utils/refund-format'

/** Đường dẫn tới yêu cầu gốc (trả phòng / chuyển phòng) của lần hoàn tiền. */
const requestPath = (item: RefundLogItem) =>
  (item.source === 'ROOM_CHECKOUT'
    ? '/requests/room-checkouts?id='
    : '/requests/room-transfers?id=') + item.requestId

/**
 * Chi tiết một lần hoàn tiền: sinh viên và tài khoản nhận, hoàn cho khoản nào, số tiền thực chi,
 * người hoàn và thời điểm, ghi chú, các tệp minh chứng (xem/tải), liên kết tới yêu cầu gốc.
 */
export function RefundLogDetailDialog({
  item,
  onClose,
}: {
  item: RefundLogItem
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const { notify } = useAppStore()
  const [detail, setDetail] = useState<RefundLogDetail | null>(null)
  const money = (value: number | null) => formatRefundMoney(value, i18n.language)

  useEffect(() => {
    refundLogApi
      .detail(item.id)
      .then(setDetail)
      .catch((e: unknown) => notify(localizeSystemText(getErrorMessage(e), t), 'error'))
  }, [item.id, notify, t])

  const row = (label: string, value: string | null | undefined) => (
    <>
      <dt className="text-app-muted">{label}</dt>
      <dd className="text-app break-words">{value || '—'}</dd>
    </>
  )

  return (
    <DialogShell
      title={t('refundLogs.detailTitle', { code: item.refundCode })}
      icon={<HandCoins size={18} />}
      onClose={onClose}
    >
      <div className="soft-success rounded-lg p-3">
        <p className="text-[12px]">{t('refundLogs.columns.amount')}</p>
        <p className="text-xl font-semibold">{money(item.amount)}</p>
        <p className="text-[12px]">
          {t(`refundLogs.sources.${item.source}`)} · {t('refundLogs.room')} {item.roomCode ?? '—'}
          {item.targetRoomCode ? ` → ${item.targetRoomCode}` : ''}
        </p>
      </div>

      <section>
        <h3 className="text-app mb-1 font-semibold">{t('refundLogs.sections.parts')}</h3>
        <ul className="space-y-0.5">
          {refundParts(item, t, money).map((p) => (
            <li key={p.label} className={p.deduct ? 'text-app-muted' : 'text-app'}>
              {p.label}: {p.value}
            </li>
          ))}
          <li className="text-app font-semibold">
            {t('refundLogs.columns.amount')}: {money(item.amount)}
          </li>
        </ul>
      </section>

      <section>
        <h3 className="text-app mb-1 font-semibold">{t('refundLogs.sections.recipient')}</h3>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {row(t('refundLogs.fields.studentName'), item.studentName)}
          {row(t('refundLogs.fields.studentCode'), item.studentCode)}
          {row(t('refundLogs.fields.accountHolder'), item.accountHolder)}
          {row(t('refundLogs.fields.bankName'), item.bankName)}
          {row(t('refundLogs.fields.accountNumber'), item.accountNumber)}
          {row(t('refundLogs.fields.bankBranch'), item.bankBranch)}
        </dl>
      </section>

      <section>
        <h3 className="text-app mb-1 font-semibold">{t('refundLogs.sections.refund')}</h3>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          {row(
            t('refundLogs.columns.refundedAt'),
            formatRefundTime(item.refundedAt, i18n.language),
          )}
          {row(
            t('refundLogs.columns.refundedBy'),
            [item.refundedByName, item.refundedByUsername].filter(Boolean).join(' · '),
          )}
          {row(t('refundLogs.columns.note'), item.note)}
        </dl>
        <Link to={requestPath(item)} className="text-primary mt-2 inline-block font-medium">
          {t('refundLogs.openRequest')}
        </Link>
      </section>

      <section>
        <h3 className="text-app mb-1 font-semibold">
          {t('refundLogs.sections.proofs')} ({item.proofCount})
        </h3>
        {detail === null ? (
          <p className="text-app-muted">{t('refundLogs.loading')}</p>
        ) : detail.proofs.length === 0 ? (
          <p className="text-app-muted">{t('refundLogs.noProofs')}</p>
        ) : (
          <ul className="space-y-2">
            {detail.proofs.map((proof) => (
              <li
                key={proof.id}
                className="border-app-border flex items-center gap-2 rounded-lg border p-2"
              >
                {proof.kind.toLowerCase() === 'image' ? (
                  <img
                    src={proof.url}
                    alt={proof.name}
                    className="h-12 w-12 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="soft-danger grid h-12 w-12 shrink-0 place-items-center rounded-lg">
                    <FileText size={16} />
                  </span>
                )}
                <FilePreviewLink href={proof.url} fileName={proof.name} className="min-w-0 flex-1">
                  <span className="text-app block truncate font-medium">{proof.name}</span>
                  <span className="text-app-muted block">{proof.size}</span>
                </FilePreviewLink>
              </li>
            ))}
          </ul>
        )}
      </section>
    </DialogShell>
  )
}
