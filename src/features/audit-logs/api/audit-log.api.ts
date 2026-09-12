import { httpClient } from '../../../common/services/axios'
export type AuditLogDto = {
  id: string
  requestId: string
  category: string
  action: string
  description: string
  outcome: string
  actorId: string
  actorUsername: string
  actorName: string
  actorRole: 'ADMIN' | 'EMPLOYEE' | 'STUDENT' | 'SYSTEM'
  targetType: string
  targetId: string
  targetName: string | null
  beforeData: unknown
  afterData: unknown
  httpMethod: string
  requestPath: string | null
  ipAddress: string | null
  userAgent: string | null
  metadata: Record<string, unknown>
  occurredAt: string
  schemaVersion: number
}

export const auditLogApi = {
  getLatest: () =>
    httpClient<AuditLogDto[]>('/management/audit-logs/search', { method: 'POST' }),
}
