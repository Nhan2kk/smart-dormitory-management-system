import { httpClient } from '../../../common/services/axios'
import type { UserRole } from '../../../common/types'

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
  actorRole: UserRole
  targetType: string
  targetId: string
  targetName: string | null
  beforeData: unknown
  afterData: unknown
  httpMethod: string
  requestPath: string
  ipAddress: string
  userAgent: string | null
  metadata: Record<string, unknown>
  occurredAt: string
  schemaVersion: number
}

export const auditLogApi = {
  getLatest: () => httpClient<AuditLogDto[]>('/management/audit-logs'),
}
