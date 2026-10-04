import type { RegistrationCampaignStatus } from '../../common/types'

export const CAMPAIGN_STATUS_CLASS: Record<RegistrationCampaignStatus, string> = {
  open: 'soft-success',
  upcoming: 'soft-warning',
  closed: 'bg-surface-muted text-app-muted',
  cancelled: 'bg-surface-muted text-app-muted',
}
