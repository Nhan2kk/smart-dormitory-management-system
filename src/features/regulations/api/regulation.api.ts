import { httpClient } from '../../../common/services/axios'
import type {
  PaginatedResponse,
  RegulationCategory,
  RegulationDocument,
  RegulationStatus,
} from '../../../common/types'

export interface RegulationQuery {
  page: number
  size: number
  keyword?: string
  categoryId?: string
  status?: RegulationStatus | ''
}

export const regulationApi = {
  list(query: RegulationQuery) {
    const params = new URLSearchParams({ page: String(query.page), size: String(query.size) })
    if (query.keyword) params.set('keyword', query.keyword)
    if (query.categoryId) params.set('categoryId', query.categoryId)
    if (query.status) params.set('status', query.status)
    return httpClient<PaginatedResponse<RegulationDocument>>(`/management/regulations?${params}`)
  },

  categories() {
    return httpClient<RegulationCategory[]>('/management/regulations/categories')
  },

  upload(file: File, title: string, categoryId: string, published: boolean) {
    const body = new FormData()
    body.append('file', file)
    body.append('title', title)
    body.append('categoryId', categoryId)
    body.append('published', String(published))
    return httpClient<RegulationDocument>('/management/regulations', { method: 'POST', body })
  },

  uploadBatch(files: File[], title: string, categoryId: string, published: boolean) {
    const body = new FormData()
    files.forEach((file) => body.append('files', file))
    body.append('title', title)
    body.append('categoryId', categoryId)
    body.append('published', String(published))
    return httpClient<
      { filename: string; document: RegulationDocument | null; error: string | null }[]
    >('/management/regulations/batch', { method: 'POST', body })
  },

  update(id: string, title: string, categoryId: string, status: RegulationStatus) {
    return httpClient<RegulationDocument>(`/management/regulations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title, categoryId, status }),
    })
  },

  remove(id: string) {
    return httpClient<void>(`/management/regulations/${id}`, { method: 'DELETE' })
  },

  createCategory(name: string) {
    return httpClient<RegulationCategory>('/management/regulations/categories', {
      method: 'POST',
      body: JSON.stringify({ name }),
    })
  },
}
