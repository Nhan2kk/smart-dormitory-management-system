import { ArrowRight, CircleHelp, LayoutGrid, ChevronRight, SearchX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, SearchToolbar } from '../../../common/components'
import { rise } from '../../../common/components/Motion'
import type { HelpOverviewProps } from '../../../common/types'
import { matchesHelpSearch } from '../utils/search'
import { HelpIcon } from './HelpIcon'
const ICON_TONES = [0, 1, 2, 3, 4, 4, 0, 2]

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
    <div className="flex min-h-0 min-w-0 flex-col gap-3 lg:h-full">
      <div className="help-search z-10 shrink-0 xl:w-[calc(100%-300px)] 2xl:w-[calc(100%-350px)]">
        <SearchToolbar
          keyword={keyword}
          onSearch={onSearch}
          placeholder={t('help.search')}
          filters={{}}
          defaultFilters={{}}
          onApply={() => {}}
          activeChips={[]}
          fullWidth
        />
      </div>
      <div className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-rows-[auto_minmax(0,1fr)]">
        <section
          aria-labelledby="help-topics"
          className="help-panel border-app-border bg-surface shadow-card flex min-h-0 min-w-0 flex-col rounded-xl border p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="help-topics" className="text-app flex items-center gap-2 text-sm font-semibold">
              <HelpIcon icon={LayoutGrid} compact />
              {t('help.topics')}
            </h2>
            <span className="text-app-muted text-[13px]" aria-live="polite">
              {t('help.results', { count: visible.length })}
            </span>
          </div>
          <div
            key={keyword}
            className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden motion-stagger grid content-start gap-3 sm:grid-cols-2 lg:max-h-72 lg:min-h-0 lg:grid-cols-2 lg:overflow-y-auto xl:grid-cols-3 2xl:grid-cols-4"
          >
            {visible.map((article) => {
              const Icon = article.icon
              return (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => onSelect(article.id)}
                  className="help-topic border-app-border bg-surface text-app hover:shadow-card-hover interactive-muted group flex min-h-24 min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition duration-200"
                >
                  <HelpIcon
                    icon={Icon}
                    articleId={article.id}
                    tone={ICON_TONES[articles.indexOf(article) % ICON_TONES.length]}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      {t(`help.articles.${article.id}.title`)}
                    </span>
                    <span className="text-app-muted mt-1 flex items-center justify-between gap-2 text-[13px]">
                      {t('help.stepCount', { count: article.stepCount })}
                      <ChevronRight
                        size={17}
                        className="help-accent transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                        aria-hidden="true"
                      />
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
          {...rise(
            1,
            'help-panel border-app-border bg-surface shadow-card flex min-h-0 min-w-0 flex-col rounded-xl border p-4 lg:max-h-full lg:self-start',
          )}
          aria-labelledby="help-questions"
        >
          <h2
            id="help-questions"
            className="text-app mb-2 flex shrink-0 items-center gap-2 text-sm font-semibold"
          >
            <HelpIcon icon={CircleHelp} compact />
            {t('help.questions')}
          </h2>
          <div className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden grid min-h-0 items-start gap-2 lg:grid-cols-2 lg:overflow-y-auto">
            {visible.map((article) => (
              <details
                key={article.id}
                className="help-faq border-app-border bg-surface group/faq rounded-xl border px-3 py-2.5"
              >
                <summary className="text-app flex cursor-pointer list-none items-start gap-2 text-[13px] font-medium [&::-webkit-details-marker]:hidden">
                  <span className="help-faq-marker" aria-hidden="true" />
                  <span className="flex-1">{t(`help.articles.${article.id}.question`)}</span>
                  <ChevronRight
                    size={15}
                    className="text-app-muted mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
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
          </div>
        </section>
      </div>
    </div>
  )
}
