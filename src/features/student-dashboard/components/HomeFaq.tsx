import { Bot, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAuthStore } from '../../../app/store/auth.store'
import { hasPermission } from '../../../common/utils/permission'
import { HELP_ARTICLES } from '../../help/data/articles'
import type { HelpLocationState } from '../../help/hooks/useHelpTopic'
import { EditorialHeading } from './EditorialHeading'

/** Câu hỏi thường gặp lấy từ các bài trợ giúp của sinh viên; mỗi câu mở ra lưu ý chính và liên kết bài đầy đủ. */
export function HomeFaq() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const [open, setOpen] = useState<string | null>(null)
  const articles = HELP_ARTICLES.filter(
    (article) =>
      article.role === 'STUDENT' &&
      (!article.permission || hasPermission(user, article.permission)),
  ).slice(0, 6)

  return (
    <section className="student-home-editorial">
      <EditorialHeading
        title={t('studentPortal.home.faq.title')}
        subtitle={t('studentPortal.home.faq.hint')}
      />
      <div className="grid gap-x-10 lg:grid-cols-2">
        {articles.map((article) => {
          const expanded = open === article.id
          return (
            <div key={article.id} className="border-app-border border-b">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : article.id)}
                className="flex w-full items-center gap-4 py-4 text-left"
              >
                <span className="text-app flex-1 text-[15px] font-semibold">
                  {t(`help.articles.${article.id}.question`)}
                </span>
                <Plus
                  size={18}
                  className={`text-primary shrink-0 transition-transform ${expanded ? 'rotate-45' : ''}`}
                />
              </button>
              {expanded && (
                <div className="text-app-muted pb-5 text-sm leading-relaxed">
                  <p>{t(`help.articles.${article.id}.note`)}</p>
                  <Link
                    to={ROUTE_PATHS.studentHelp}
                    state={{ topic: article.id } satisfies HelpLocationState}
                    className="student-home-link mt-2.5"
                  >
                    {t('studentPortal.home.faq.guide')}
                  </Link>
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="mt-8 text-center">
        <Link to={ROUTE_PATHS.studentChatAssistant} className="student-home-link">
          <Bot size={16} /> {t('studentPortal.home.faq.askAssistant')}
        </Link>
      </div>
    </section>
  )
}
