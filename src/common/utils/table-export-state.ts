const activeExports = new Set<string>()
const listeners = new Set<() => void>()
export function isTableExporting(tableId?: string) {
  return !!tableId && activeExports.has(tableId)
}
export function setTableExporting(tableId: string | undefined, exporting: boolean) {
  if (!tableId || isTableExporting(tableId) === exporting) return
  if (exporting) activeExports.add(tableId)
  else activeExports.delete(tableId)
  listeners.forEach((listener) => listener())
}
export function subscribeTableExports(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
