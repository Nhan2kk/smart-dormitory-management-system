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
    return httpClient<PaginatedResponse<RegulationDocument>>(`/regulations?${params}`)
  },

  categories() {
    return httpClient<RegulationCategory[]>('/regulations/categories')
  },

  upload(file: File, title: string, categoryId: string, published: boolean) {
    const body = new FormData()
    body.append('file', file)
    body.append('title', title)
    body.append('categoryId', categoryId)
    body.append('published', String(published))
    return httpClient<RegulationDocument>('/regulations', { method: 'POST', body })
  },

  update(id: string, title: string, categoryId: string, status: RegulationStatus) {
    return httpClient<RegulationDocument>(`/regulations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ title, categoryId, status }),
    })
  },

  remove(id: string) {
    return httpClient<void>(`/regulations/${id}`, { method: 'DELETE' })
  },

  createCategory(name: string) {
    return httpClient<RegulationCategory>('/regulations/categories', {
      method: 'POST',
      body: JSON.stringify({ name }),
    })
  },
}
