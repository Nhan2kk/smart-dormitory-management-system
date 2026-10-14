import { isTableExporting, subscribeTableExports } from '../utils/table-export-state'
import { useEffect, useSyncExternalStore } from 'react'
import { collectExportRows } from '../services/report-export'
const sources = new Map<string, () => Promise<unknown[]>>()
export function getReportExportSource<T>(tableId?: string): (() => Promise<T[]>) | undefined {
  return sources.get(tableId ?? '') as (() => Promise<T[]>) | undefined
}
export function useReportExportSource<T>(
  tableId: string,
  loadPage: (page: number) => Promise<{ content: T[]; totalPages: number }>,
) {
  useEffect(() => {
    const load = () => collectExportRows(loadPage)
    sources.set(tableId, load)
    return () => {
      if (sources.get(tableId) === load) sources.delete(tableId)
    }
  }, [tableId, loadPage])
}
export function openTableExport(tableId: string) {
  window.dispatchEvent(new CustomEvent('table-export', { detail: tableId }))
}

export function useTableExportBusy(tableId?: string) {
  return useSyncExternalStore(
    subscribeTableExports,
    () => isTableExporting(tableId),
    () => false,
  )
}
