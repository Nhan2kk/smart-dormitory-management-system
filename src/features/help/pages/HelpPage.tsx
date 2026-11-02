import { useState } from 'react'
import { BookOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useAppStore } from '../../../app/store'
import { useAuthStore } from '../../../app/store/auth.store'
import { Button } from '../../../common/components'
import { rise } from '../../../common/components/Motion'
import type { HelpFeedback } from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'
import { HelpOverview } from '../components/HelpOverview'
import { HelpArticleView } from '../components/HelpArticleView'
import { HelpSupportCard } from '../components/HelpSupportCard'
import { StudentHelpCenter } from '../components/StudentHelpCenter'
import { HELP_ARTICLES } from '../data/articles'
import { HelpIcon } from '../components/HelpIcon'
import { HelpIllustration } from '../components/HelpIllustration'
import '../help.css'

/** Shared screen composition; content and actions are scoped to the authenticated role. */
export function HelpPage() {
  const { user } = useAuthStore()
  const { notify } = useAppStore()
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const [feedback, setFeedback] = useState<HelpFeedback>({})
  if (!user) return null
  // Sinh viên dùng trung tâm trợ giúp dạng website; quản lý và nhân viên giữ màn hình cũ.
  if (user.role === 'STUDENT') return <StudentHelpCenter user={user} />
  const articles = HELP_ARTICLES.filter((article) => article.role === user.role)
  const topic = params.get('topic')
  const selected = articles.find((article) => article.id === topic)
  const keyword = params.get('q') ?? ''
  const select = (id: string) =>
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      next.set('topic', id)
      return next
    })
  const back = () =>
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      next.delete('topic')
      return next
    })
  return (
    <div className="help-page flex h-full min-h-0 flex-col gap-4 text-[13px]">
      {!selected && <HelpIllustration />}
      <header className="help-heading flex shrink-0 items-center gap-4">
        <span className="help-title-icon help-icon">
          <HelpIcon icon={BookOpen} />
        </span>
        <div className="min-w-0">
          <h1 className="text-app text-[22px] font-semibold">{t(`help.roles.${user.role}`)}</h1>
          <p className="text-app-muted mt-2 text-[13px]">{t(`help.intro.${user.role}`)}</p>
        </div>
      </header>
      <div
        key={`${user.id}:${selected?.id ?? 'overview'}`}
        className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-h-0 flex-1 overflow-y-auto pb-2 lg:overflow-hidden"
      >
        <div className="grid items-start gap-3 lg:h-full lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-stretch 2xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex min-h-0 min-w-0 flex-col gap-3 lg:overflow-y-auto">
            {selected ? (
              <HelpArticleView
                key={selected.id}
                article={selected}
                related={articles.filter((article) => article.id !== selected.id).slice(0, 3)}
                canOpen={hasPermission(user, selected.permission)}
                feedback={feedback[selected.id]}
                onSelect={select}
                onBack={back}
                onFeedback={(value) => {
                  setFeedback((previous) => ({ ...previous, [selected.id]: value }))
                  notify(t('help.feedbackThanks'), 'success')
                }}
              />
            ) : topic ? (
              <section {...rise(0, 'border-app-border bg-surface rounded-xl border p-4')}>
                <p className="text-app-muted mb-4">{t('help.invalidTopic')}</p>
                <Button variant="secondary" onClick={back}>
                  {t('help.back')}
                </Button>
              </section>
            ) : (
              <>
                <HelpOverview
                  articles={articles}
                  keyword={keyword}
                  onSelect={select}
                  onSearch={(value) =>
                    setParams(
                      (previous) => {
                        const next = new URLSearchParams(previous)
                        if (value) next.set('q', value)
                        else next.delete('q')
                        return next
                      },
                      { replace: true },
                    )
                  }
                />
              </>
            )}
          </div>
          <HelpSupportCard user={user} />
        </div>
      </div>
    </div>
  )
}
