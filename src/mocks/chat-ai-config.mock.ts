import type { ChatAiConfiguration } from '../common/types'

export const MOCK_CHAT_AI_CONFIGURATION: ChatAiConfiguration = {
  enabled: true,
  regulationsOnly: true,
  allowOutOfScope: false,
  dataSources: [
    { id: 'regulations', labelKey: 'chatAi.dataSources.regulations', enabled: true },
    { id: 'rooms', labelKey: 'chatAi.dataSources.rooms', enabled: true },
    { id: 'guides', labelKey: 'chatAi.dataSources.guides', enabled: true },
    { id: 'utilities', labelKey: 'chatAi.dataSources.utilities', enabled: false },
    { id: 'faq', labelKey: 'chatAi.dataSources.faq', enabled: true },
    { id: 'services', labelKey: 'chatAi.dataSources.services', enabled: false },
    { id: 'personal_data', labelKey: 'chatAi.dataSources.personal_data', enabled: true },
    { id: 'management_data', labelKey: 'chatAi.dataSources.management_data', enabled: true },
    { id: 'facility_data', labelKey: 'chatAi.dataSources.facility_data', enabled: true },
    { id: 'policy_data', labelKey: 'chatAi.dataSources.policy_data', enabled: true },
    { id: 'staff_data', labelKey: 'chatAi.dataSources.staff_data', enabled: true },
    { id: 'structured_query', labelKey: 'chatAi.dataSources.structured_query', enabled: true },
  ],
  welcomeMessage: '',
  fallbackMessage: '',
  tone: 'friendly',
  language: 'vi',
  quickQuestions: [
    { id: 'q1', textKey: 'chatAi.questions.registration' },
    { id: 'q2', textKey: 'chatAi.questions.curfew' },
    { id: 'q3', textKey: 'chatAi.questions.utilities' },
    { id: 'q4', textKey: 'chatAi.questions.guests' },
    { id: 'q5', textKey: 'chatAi.questions.maintenance' },
  ],
}
