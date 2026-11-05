import { appConfig } from '../../../config'
import { httpClient } from '../../services/axios'
import { resolveFileMimeType, withFileExtension } from '../../utils/file-metadata'

export async function loadPreviewFile(url: string): Promise<Blob> {
  const target = new URL(url, window.location.href)
  const api = new URL(appConfig.apiUrl, window.location.href)
  if (
    target.origin === api.origin &&
    target.pathname.startsWith(`${api.pathname.replace(/\/$/, '')}/`)
  ) {
    return httpClient<Blob>(
      target.pathname.slice(api.pathname.replace(/\/$/, '').length) + target.search,
      { responseType: 'blob' },
    )
  }
  if (!['http:', 'https:', 'blob:'].includes(target.protocol)) throw new Error('Invalid file URL')
  const response = await fetch(target.href)
  if (!response.ok) throw new Error(`File request failed (${response.status})`)
  return response.blob()
}

export async function downloadFile(url: string, name?: string, mimeType?: string) {
  const blob = await loadPreviewFile(url)
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = withFileExtension(
    name || 'download',
    resolveFileMimeType(name || '', mimeType, blob.type),
  )
  link.click()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}
