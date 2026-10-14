import type { ReactNode } from 'react'
import type { DataTableColumn } from '../types'
import { httpClient } from './axios'
import { saveBlob } from '../utils/file-download'
export type ReportMetadata = { title: string; unit: string; reportCode: string; period: string }
export async function exportTable<T>(
  rows: T[],
  columns: DataTableColumn<T>[],
  metadata: ReportMetadata,
) {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const text = (node: ReactNode): string => {
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    const template = document.createElement('template')
    template.innerHTML = renderToStaticMarkup(node)
    template.content
      .querySelectorAll('svg, input, [aria-hidden="true"]')
      .forEach((el) => el.remove())
    template.content.querySelectorAll('br').forEach((el) => el.replaceWith('\n'))
    template.content.querySelectorAll('div, p').forEach((el) => el.append('\n'))
    return template.content.textContent?.trim() ?? ''
  }
  const data: Record<string, string | number | null>[] = []
  for (let start = 0; start < rows.length; start += 200) {
    rows.slice(start, start + 200).forEach((row, offset) => {
      const index = start + offset
      data.push(
        Object.fromEntries(
          columns.map((column) => [
            column.key,
            column.dataColumn === 'index'
              ? index + 1
              : column.exportValue
                ? column.exportValue(row)
                : text(column.render(row, index)),
          ]),
        ),
      )
    })
    await new Promise<void>((resolve) => setTimeout(resolve, 0))
  }
  const blob = await httpClient<Blob>('/management/exports/excel', {
    method: 'POST',
    responseType: 'blob',
    body: JSON.stringify({
      ...metadata,
      columns: columns.map((column) => ({
        key: column.key,
        label: text(column.header),
        type: column.exportType ?? (column.dataColumn === 'index' ? 'number' : 'text'),
      })),
      rows: data,
    }),
  })
  saveBlob(blob, `bao-cao-${new Date().toISOString().slice(0, 10)}.xlsx`)
}
export async function collectExportRows<T>(
  loadPage: (page: number) => Promise<{ content: T[]; totalPages: number }>,
): Promise<T[]> {
  const first = await loadPage(0)
  const rows = [...first.content]
  if (rows.length > 50000 || first.totalPages * first.content.length > 50000)
    throw new Error('Báo cáo quá lớn, hãy thu hẹp bộ lọc (tối đa 50.000 dòng)')
  for (let page = 1; page < first.totalPages; page++) {
    rows.push(...(await loadPage(page)).content)
    if (rows.length > 50000) throw new Error('Báo cáo tối đa 50.000 dòng, hãy thu hẹp bộ lọc')
  }
  return rows
}
