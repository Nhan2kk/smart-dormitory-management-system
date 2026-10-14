import { httpClient } from '../../../common/services/axios'
import type { AttachmentRecord } from '../../../common/types'

export const attachmentApi = {
  async upload(file: File): Promise<AttachmentRecord> {
    const formData = new FormData()
    formData.append('file', file)
    return httpClient<AttachmentRecord>('/attachments', {
      method: 'POST',
      body: formData,
    })
  },

  async uploadBatch(files: File[]): Promise<AttachmentRecord[]> {
    if (!files.length) return []
    if (
      files.length > 10 ||
      files.some((file) => file.size > 10 * 1024 * 1024) ||
      files.reduce((n, file) => n + file.size, 0) > 48 * 1024 * 1024
    ) {
      throw new Error('Mỗi lần tối đa 10 tệp, 10MB/tệp và tổng 48MB')
    }
    const formData = new FormData()
    files.forEach((file) => formData.append('files', file))
    return httpClient<AttachmentRecord[]>('/attachments/batch', { method: 'POST', body: formData })
  },

  async uploadAll(files: File[]): Promise<AttachmentRecord[]> {
    return attachmentApi.uploadBatch(files)
  },
}
