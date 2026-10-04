import type { RoomTransferHistoryItem } from '../types'

export type RawTimelineItem = {
  status: string
  occurredAt: string | null
  actor: string | null
}

const CAMEL_CASE_STATUS: Record<string, string> = {
  awaiting_approval: 'awaitingApproval',
  awaiting_settlement: 'awaitingSettlement',
  inspection_scheduled: 'inspectionScheduled',
}

const TERMINAL_STATUSES = new Set(['approved', 'rejected', 'completed', 'cancelled', 'expired'])

/**
 * BE trả history dạng thô ({status,occurredAt,actor}) tính từ submittedAt/processedAt — FE tự
 * map sang nhãn đa ngôn ngữ. `namespace` là tiền tố i18n (vd `roomTransfer`, `roomCheckout`,
 * `supportMaintenance`), mỗi namespace có khoá `history.<status>` tương ứng.
 */
export function mapRequestTimeline(
  history: RawTimelineItem[],
  namespace: string,
  currentStatus: string,
): RoomTransferHistoryItem[] {
  return history.map((item, index) => {
    const key = CAMEL_CASE_STATUS[item.status] ?? item.status
    const isLast = index === history.length - 1
    return {
      id: `${item.status}-${index}`,
      labelKey: `${namespace}.history.${key}`,
      occurredAt: item.occurredAt ?? undefined,
      state: isLast && !TERMINAL_STATUSES.has(currentStatus) ? 'current' : 'completed',
    }
  })
}
