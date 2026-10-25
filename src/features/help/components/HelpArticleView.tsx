import { ArrowLeft, ArrowUpRight, ThumbsUp, MessageCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Button } from '../../../common/components'
import { rise } from '../../../common/components/Motion'
import type { HelpArticleViewProps } from '../../../common/types'

export function HelpArticleView({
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
  return (
    <article {...rise(0, 'border-app-border bg-surface min-w-0 rounded-xl border p-4')}>
      <Button variant="secondary" onClick={onBack} className="mb-4 inline-flex items-center gap-2">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('help.back')}
      </Button>
      <h2 className="text-app flex items-center gap-2 text-sm font-semibold">
        <Icon size={20} className="text-primary shrink-0" aria-hidden="true" />
        {t(`help.articles.${article.id}.title`)}
      </h2>
      <h3 className="text-app mt-5 text-sm font-semibold">{t('help.steps')}</h3>
      <ol className="motion-stagger text-app mt-3 list-decimal space-y-3 pl-5 text-[13px] marker:font-semibold marker:text-primary">
        {Array.from({ length: article.stepCount }, (_, i) => (
          <li key={i} className="pl-1">
            {t(`help.articles.${article.id}.steps.${i}`)}
          </li>
        ))}
      </ol>
      <section className="bg-surface-muted mt-4 rounded-lg p-3">
        <h3 className="text-app mb-2 text-sm font-semibold">{t('help.notes')}</h3>
        <p className="text-app-muted text-[13px]">{t(`help.articles.${article.id}.note`)}</p>
      </section>
      {canOpen ? (
        <Link
          to={article.path}
          className="btn-sidebar mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-semibold"
        >
          {t('help.openModule')}
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      ) : (
        <p className="text-app-muted mt-4 text-[13px]">{t('help.noAccess')}</p>
      )}
      <section className="border-app-border mt-5 border-t pt-4">
        <h3 className="text-app mb-3 text-sm font-semibold">{t('help.related')}</h3>
        <div className="flex flex-wrap gap-2">
          {related.map((item) => (
            <Button key={item.id} variant="secondary" onClick={() => onSelect(item.id)}>
              {t(`help.articles.${item.id}.title`)}
            </Button>
          ))}
        </div>
      </section>
      <section className="border-app-border mt-5 border-t pt-4">
        <h3 className="text-app mb-3 text-sm font-semibold">{t('help.feedback')}</h3>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={feedback === 'helpful' ? 'primary' : 'secondary'}
            aria-pressed={feedback === 'helpful'}
            onClick={() => onFeedback('helpful')}
            className="inline-flex items-center gap-2"
          >
            <ThumbsUp size={15} aria-hidden="true" />
            {t('help.useful')}
          </Button>
          <Button
            variant={feedback === 'more' ? 'primary' : 'secondary'}
            aria-pressed={feedback === 'more'}
            onClick={() => onFeedback('more')}
            className="inline-flex items-center gap-2"
          >
            <MessageCircle size={15} aria-hidden="true" />
            {t('help.notUseful')}
          </Button>
        </div>
        {feedback === 'more' && (
          <p className="text-app-muted mt-3 text-[13px]" role="status">
            {t('help.feedbackHint')}
          </p>
        )}
      </section>
    </article>
  )
}
