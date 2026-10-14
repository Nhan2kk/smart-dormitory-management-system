import type { ReactNode } from 'react'
import type { DataTableColumn } from '../types'
import { httpClient } from './axios'
import { saveBlob } from '../utils/file-download'
export type ReportMetadata = { title: string; unit: string; reportCode: string; period: string }
export async function exportTable<T>(
  rows: T[],
  columns: DataTableColumn<T>[],
  metadata: ReportMetadata,
  fileName: string,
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
  saveBlob(blob, fileName)
}
export { collectExportRows } from '../utils/export-pagination'
