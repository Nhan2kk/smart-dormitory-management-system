import type { LucideIcon } from 'lucide-react'
import type { AppRoutePath } from './app.type'
import type { AuthUser, UserRole } from './auth.type'

export type HelpArticle = {
  id: string
  role: UserRole
  icon: LucideIcon
  path: AppRoutePath
  permission?: string
  stepCount: number
}

export type HelpFeedback = Record<string, 'helpful' | 'more'>
export type HelpIconProps = {
  icon: LucideIcon
  articleId?: string
  tone?: number
  compact?: boolean
}

export type HelpOverviewProps = {
  articles: HelpArticle[]
  keyword: string
  onSearch: (value: string) => void
  onSelect: (id: string) => void
}

export type HelpArticleViewProps = {
  article: HelpArticle
  related: HelpArticle[]
  canOpen: boolean
  feedback?: 'helpful' | 'more'
  onSelect: (id: string) => void
  onBack: () => void
  onFeedback: (value: 'helpful' | 'more') => void
}

export type HelpSupportCardProps = {
  user: AuthUser
}
