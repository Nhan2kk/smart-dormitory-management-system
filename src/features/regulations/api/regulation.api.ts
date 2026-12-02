import { httpClient } from '../../../common/services/axios'
import { filterBody } from '../../../common/utils/search-body'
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
  sortBy?: string
  sortDirection?: 'asc' | 'desc'
}

export const regulationApi = {
  list(query: RegulationQuery) {
    return httpClient<PaginatedResponse<RegulationDocument>>('/management/regulations/search', {
      method: 'POST',
      body: filterBody(query),
    })
  },

  categories() {
    return httpClient<RegulationCategory[]>('/management/regulations/categories/search', {
      method: 'POST',
    })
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
