import { ArrowRight, ChevronRight, Lightbulb, Lock, MessageCircle, ThumbsUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { HelpArticleViewProps } from '../../../common/types'

/**
 * Bài hướng dẫn chi tiết theo phong cách cổng sinh viên: đường dẫn, đầu bài có biểu tượng, các bước dạng
 * dòng thời gian, khung lưu ý, nút mở chức năng, hướng dẫn liên quan và đánh giá mức hữu ích.
 */
export function StudentHelpArticle({
  article,
  related,
  canOpen,
  feedback,
  onSelect,
  onBack,
  onFeedback,
}: HelpArticleViewProps) {
  const { t } = useTranslation()
  const Icon = article.icon
  const key = `help.articles.${article.id}`
  return (
    <article className="min-w-0">
      <nav className="student-help-crumbs" aria-label={t('studentPortal.help.eyebrow')}>
        <button type="button" onClick={onBack} className="hover:underline">
          {t('studentPortal.help.eyebrow')}
        </button>
        <ChevronRight size={14} aria-hidden />
        <span className="text-app truncate">{t(`${key}.title`)}</span>
      </nav>

      <header className="student-help-article-head">
        <span className="student-help-topic-icon is-large">
          <Icon size={30} strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <h1 className="student-help-article-title">{t(`${key}.title`)}</h1>
          <p className="text-app-muted mt-1.5 text-[15px]">{t(`${key}.question`)}</p>
          <span className="student-help-step-chip mt-3">
            {t('help.stepCount', { count: article.stepCount })}
          </span>
        </div>
      </header>

      <section className="student-help-article-card">
        <h2 className="text-app text-base font-bold">{t('help.steps')}</h2>
        <ol className="student-help-steps">
          {Array.from({ length: article.stepCount }, (_, index) => (
            <li key={index}>
              <span className="student-help-step-number">{index + 1}</span>
              <p className="text-app pt-1 text-[15px] leading-relaxed">
                {t(`${key}.steps.${index}`)}
              </p>
            </li>
          ))}
        </ol>

        <aside className="student-help-note">
          <Lightbulb size={20} className="shrink-0" aria-hidden />
          <div>
            <p className="text-app text-sm font-bold">{t('help.notes')}</p>
            <p className="text-app-muted mt-1 text-sm leading-relaxed">{t(`${key}.note`)}</p>
          </div>
        </aside>

        {canOpen ? (
          <Link to={article.path} className="student-help-primary student-help-open">
            {t('help.openModule')} <ArrowRight size={16} />
          </Link>
        ) : (
          <p className="text-app-muted mt-5 flex items-start gap-2 text-sm">
            <Lock size={16} className="mt-0.5 shrink-0" aria-hidden />
            {t('help.noAccess')}
          </p>
        )}
      </section>

      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="text-app text-base font-bold">{t('help.related')}</h2>
          <div className="student-help-related">
            {related.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                className="student-help-topic is-compact"
              >
                <span className="student-help-topic-icon">
                  <item.icon size={20} strokeWidth={1.8} />
                </span>
                <span className="text-app min-w-0 flex-1 text-sm font-semibold">
                  {t(`help.articles.${item.id}.title`)}
                </span>
                <ArrowRight size={16} className="text-primary shrink-0" aria-hidden />
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="student-help-feedback">
        <p className="text-app text-sm font-semibold">{t('help.feedback')}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={feedback === 'helpful'}
            onClick={() => onFeedback('helpful')}
            className={`student-help-feedback-button ${feedback === 'helpful' ? 'is-active' : ''}`}
          >
            <ThumbsUp size={15} aria-hidden /> {t('help.useful')}
          </button>
          <button
            type="button"
            aria-pressed={feedback === 'more'}
            onClick={() => onFeedback('more')}
            className={`student-help-feedback-button ${feedback === 'more' ? 'is-active' : ''}`}
          >
            <MessageCircle size={15} aria-hidden /> {t('help.notUseful')}
          </button>
        </div>
        {feedback === 'more' && (
          <p className="text-app-muted w-full text-sm" role="status">
            {t('help.feedbackHint')}
          </p>
        )}
      </section>
    </article>
  )
}
