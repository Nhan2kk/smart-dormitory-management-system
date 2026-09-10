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

  async uploadAll(files: File[]): Promise<AttachmentRecord[]> {
    return Promise.all(files.map((file) => attachmentApi.upload(file)))
  },
}
