import { useReportExportSource } from '../../../common/hooks/useReportExportSource'
/*eslint-disable */
import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from '../../../common/services/interceptor'
import {
  roomTransferRequestApi,
  type RoomTransferSearchQuery,
} from '../api/room-transfer-request.api'
import type { RoomTransferRequest, RoomTransferRequestStatus } from '../../../common/types'

export const TRANSFER_STATUS_VALUES: RoomTransferRequestStatus[] = [
  'pending',
  'inspection_scheduled',
  'inspected',
  'awaiting_settlement',
  'approved',
  'rejected',
  'expired',
]

type Totals = { total: number } & Record<RoomTransferRequestStatus, number>

const EMPTY_TOTALS: Totals = {
  total: 0,
  pending: 0,
  inspection_scheduled: 0,
  inspected: 0,
  awaiting_settlement: 0,
  approved: 0,
  rejected: 0,
  expired: 0,
}

export function useRoomTransferRequestsAdmin(query: RoomTransferSearchQuery) {
  useReportExportSource('room-transfer-requests.list', (page) =>
    roomTransferRequestApi.search({ ...query, page, size: 100 }),
  )
  const { page, size, keyword, status, currentBuilding, desiredBuilding, fromDate, toDate } = query
  const [items, setItems] = useState<RoomTransferRequest[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [totals, setTotals] = useState<Totals>(EMPTY_TOTALS)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const [pageResult, total, ...byStatus] = await Promise.all([
        roomTransferRequestApi.search({
          page,
          size,
          keyword,
          status,
          currentBuilding,
          desiredBuilding,
          fromDate,
          toDate,
        }),
        roomTransferRequestApi.search({ page: 0, size: 1 }),
        ...TRANSFER_STATUS_VALUES.map((value) =>
          roomTransferRequestApi.search({ page: 0, size: 1, status: value }),
        ),
      ])
      setItems(pageResult.content)
      setTotalElements(pageResult.totalElements)
      setTotalPages(pageResult.totalPages)
      const next: Totals = { ...EMPTY_TOTALS, total: total.totalElements }
      TRANSFER_STATUS_VALUES.forEach((value, index) => {
        next[value] = byStatus[index].totalElements
      })
      setTotals(next)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setIsLoading(false)
    }
  }, [page, size, keyword, status, currentBuilding, desiredBuilding, fromDate, toDate])

  useEffect(() => {
    void load()
  }, [load])

  return { items, totalElements, totalPages, totals, isLoading, error, reload: load }
}
