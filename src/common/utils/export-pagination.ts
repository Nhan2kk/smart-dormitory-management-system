export async function collectExportRows<T>(
  loadPage: (page: number) => Promise<{ content: T[]; totalPages: number }>,
): Promise<T[]> {
  const first = await loadPage(0)
  const rows = [...first.content]
  for (let page = 1; page < first.totalPages; page++) {
    rows.push(...(await loadPage(page)).content)
  }
  return rows
}
