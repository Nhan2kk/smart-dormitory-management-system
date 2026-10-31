export type ChatAiDataSourceId =
  | 'regulations'
  | 'guides'
  | 'faq'
  | 'rooms'
  | 'utilities'
  | 'services'
  | 'personal_data'
  | 'management_data'
  | 'facility_data'
  | 'policy_data'
  | 'staff_data'
  | 'structured_query'

export interface ChatAiDataSource {
  id: ChatAiDataSourceId
  labelKey: string
  enabled: boolean
}

export interface ChatAiQuickQuestion {
  id: string
  textKey: string
}

export interface ChatAiConfiguration {
  enabled: boolean
  regulationsOnly: boolean
  allowOutOfScope: boolean
  dataSources: ChatAiDataSource[]
  welcomeMessage: string
  fallbackMessage: string
  tone: 'friendly' | 'concise' | 'formal'
  language: 'vi' | 'en'
  quickQuestions: ChatAiQuickQuestion[]
}
