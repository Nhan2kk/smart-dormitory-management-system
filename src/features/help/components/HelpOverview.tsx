import { ArrowRight, BookOpen, SearchX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, SearchToolbar } from '../../../common/components'
import { rise } from '../../../common/components/Motion'
import type { HelpOverviewProps } from '../../../common/types'
import { matchesHelpSearch } from '../utils/search'

export function HelpOverview({ articles, keyword, onSearch, onSelect }: HelpOverviewProps) {
  const { t } = useTranslation()
  const visible = articles.filter((article) =>
    matchesHelpSearch(
      [
        t(`help.articles.${article.id}.title`),
        t(`help.articles.${article.id}.note`),
        ...Array.from({ length: article.stepCount }, (_, i) =>
          t(`help.articles.${article.id}.steps.${i}`),
        ),
      ].join(' '),
      keyword,
    ),
  )

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SearchToolbar
        keyword={keyword}
        onSearch={onSearch}
        placeholder={t('help.search')}
        filters={{}}
        defaultFilters={{}}
        onApply={() => {}}
        activeChips={[]}
      />
      <section aria-labelledby="help-topics">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="help-topics" className="text-app text-sm font-semibold">
            {t('help.topics')}
          </h2>
          <span className="text-app-muted text-[13px]" aria-live="polite">
            {t('help.results', { count: visible.length })}
          </span>
        </div>
        <div key={keyword} className="motion-stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((article) => {
            const Icon = article.icon
            return (
              <button
                key={article.id}
                type="button"
                onClick={() => onSelect(article.id)}
                className="border-app-border bg-surface text-app hover:border-primary/50 interactive-muted flex min-w-0 items-start gap-3 rounded-xl border p-4 text-left transition"
              >
                <span className="soft-primary shrink-0 rounded-lg p-2">
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {t(`help.articles.${article.id}.title`)}
                  </span>
                  <span className="text-app-muted mt-2 flex items-center justify-between gap-2 text-[13px]">
                    {t('help.stepCount', { count: article.stepCount })}
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </span>
              </button>
            )
          })}
        </div>
        {visible.length === 0 && (
          <div className="border-app-border bg-surface flex flex-col items-center gap-3 rounded-xl border p-5 text-center">
            <SearchX size={28} className="text-app-muted" aria-hidden="true" />
            <p className="text-app-muted">{t('help.empty')}</p>
            <Button variant="secondary" onClick={() => onSearch('')}>
              {t('help.clear')}
            </Button>
          </div>
        )}
      </section>
      <section
        {...rise(1, 'border-app-border bg-surface rounded-xl border p-4')}
        aria-labelledby="help-questions"
      >
        <h2
          id="help-questions"
          className="text-app mb-2 flex items-center gap-2 text-sm font-semibold"
        >
          <BookOpen size={17} aria-hidden="true" />
          {t('help.questions')}
        </h2>
        {visible.map((article) => (
          <details key={article.id} className="border-app-border border-b py-3 last:border-b-0">
            <summary className="text-app cursor-pointer text-[13px] font-medium">
              {t(`help.articles.${article.id}.question`)}
            </summary>
            <div className="motion-stagger">
              <p className="text-app-muted mt-3 text-[13px]">
                {t(`help.articles.${article.id}.note`)}
              </p>
              <button
                type="button"
                onClick={() => onSelect(article.id)}
                className="text-primary mt-3 inline-flex items-center gap-2 text-[13px] font-medium"
              >
                {t(`help.articles.${article.id}.title`)}
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </details>
        ))}
      </section>
    </div>
  )
}
