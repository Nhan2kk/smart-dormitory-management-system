import '../student-help.css'
import {
  ArrowRight,
  Bot,
  Check,
  Headset,
  Plus,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { useAppStore } from '../../../app/store'
import type { AuthUser, HelpArticle, HelpFeedback } from '../../../common/types'
import { hasPermission } from '../../../common/utils/permission'
import { HELP_ARTICLES } from '../data/articles'
import { matchesHelpSearch } from '../utils/search'
import { StudentHelpArticle } from './StudentHelpArticle'

/**
 * Trung tâm trợ giúp dạng website cho sinh viên: dải tìm kiếm, chủ đề, câu hỏi thường gặp và cột hỗ trợ.
 * Bài hướng dẫn chi tiết dùng StudentHelpArticle (cùng nội dung với trang trợ giúp chung).
 */
export function StudentHelpCenter({ user }: { user: AuthUser }) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [params, setParams] = useSearchParams()
  const [feedback, setFeedback] = useState<HelpFeedback>({})
  const articles = HELP_ARTICLES.filter((article) => article.role === 'STUDENT')
  const topic = params.get('topic')
  const keyword = params.get('q') ?? ''
  const selected = articles.find((article) => article.id === topic)

  const update = (change: (next: URLSearchParams) => void, replace = false) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        change(next)
        return next
      },
      { replace },
    )
  const select = (id: string) => update((next) => next.set('topic', id))
  const back = () => update((next) => next.delete('topic'))
  const search = (value: string) =>
    update((next) => {
      next.delete('topic')
      if (value.trim()) next.set('q', value.trim())
      else next.delete('q')
    }, true)

  return (
    <div className="student-help">
      {selected ? (
        <div className="student-help-body">
          <StudentHelpArticle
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
          <HelpSidebar />
        </div>
      ) : (
        <>
          <HelpHero keyword={keyword} onSearch={search} />
          <div className="student-help-body">
            <HelpOverview
              articles={articles}
              keyword={keyword}
              onSelect={select}
              onSearch={search}
            />
            <HelpSidebar />
          </div>
        </>
      )}
    </div>
  )
}

/** Dải đầu trang: tiêu đề, ô tìm kiếm có nút và các gợi ý tìm nhanh. */
function HelpHero({ keyword, onSearch }: { keyword: string; onSearch: (value: string) => void }) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState(keyword)
  const [lastKeyword, setLastKeyword] = useState(keyword)
  // Từ khóa đổi từ bên ngoài (bấm gợi ý, quay lại trang) thì ô tìm kiếm đồng bộ theo.
  if (lastKeyword !== keyword) {
    setLastKeyword(keyword)
    setDraft(keyword)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    onSearch(draft)
  }
  return (
    <section className="student-help-hero">
      <p className="text-primary text-xs font-bold tracking-[0.2em] uppercase">
        {t('studentPortal.help.eyebrow')}
      </p>
      <h1 className="student-help-title">{t('studentPortal.help.title')}</h1>
      <p className="text-app-muted mt-2 text-base">{t('studentPortal.help.subtitle')}</p>
      <form onSubmit={submit} className="student-help-search" role="search">
        <Search size={20} className="text-app-muted ml-4 shrink-0" />
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t('studentPortal.help.searchPlaceholder')}
          aria-label={t('studentPortal.help.searchPlaceholder')}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && draft) {
              setDraft('')
              onSearch('')
            }
          }}
          className="text-app min-w-0 flex-1 bg-transparent px-3 text-[15px] outline-none"
        />
        {draft && (
          <button
            type="button"
            aria-label={t('studentPortal.help.clear')}
            onClick={() => {
              setDraft('')
              onSearch('')
            }}
            className="text-app-muted interactive-muted mr-2 grid h-8 w-8 shrink-0 place-items-center rounded-full"
          >
            <X size={16} />
          </button>
        )}
        <button
          type="submit"
          aria-label={t('studentPortal.help.search')}
          className="student-help-search-button"
        >
          <Search size={18} className="sm:hidden" aria-hidden />
          <span className="hidden sm:inline">{t('studentPortal.help.search')}</span>
        </button>
      </form>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[13px]">
        <span className="text-app-muted">{t('studentPortal.help.suggestions')}</span>
        {(t('studentPortal.help.suggestionItems', { returnObjects: true }) as string[]).map(
          (item) => (
            <button
              key={item}
              type="button"
              onClick={() => onSearch(item)}
              className="student-help-chip"
            >
              {item}
            </button>
          ),
        )}
      </div>
    </section>
  )
}

/** Lưới chủ đề và câu hỏi thường gặp, lọc theo từ khóa tìm kiếm. */
function HelpOverview({
  articles,
  keyword,
  onSelect,
  onSearch,
}: {
  articles: HelpArticle[]
  keyword: string
  onSelect: (id: string) => void
  onSearch: (value: string) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState<string | null>(null)
  const visible = articles.filter((article) =>
    matchesHelpSearch(
      [
        t(`help.articles.${article.id}.title`),
        t(`help.articles.${article.id}.question`),
        t(`help.articles.${article.id}.note`),
        ...Array.from({ length: article.stepCount }, (_, i) =>
          t(`help.articles.${article.id}.steps.${i}`),
        ),
      ].join(' '),
      keyword,
    ),
  )

  return (
    <div className="min-w-0">
      <section>
        <h2 className="student-help-heading">{t('studentPortal.help.topics')}</h2>
        <p className="text-app-muted mt-1 text-sm" aria-live="polite">
          {keyword
            ? t('studentPortal.help.results', { count: visible.length, keyword })
            : t('studentPortal.help.topicCount', { count: articles.length })}
        </p>
        {visible.length === 0 ? (
          <div className="student-help-empty">
            <SearchX size={28} />
            <p>{t('studentPortal.help.empty')}</p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button type="button" onClick={() => onSearch('')} className="student-home-link">
                {t('studentPortal.help.clear')}
              </button>
              <Link to={ROUTE_PATHS.studentChatAssistant} className="student-home-link">
                <Bot size={15} /> {t('studentPortal.help.askAssistant')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="student-help-topics">
            {visible.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => onSelect(article.id)}
                className="student-help-topic"
              >
                <span className="student-help-topic-icon">
                  <article.icon size={24} strokeWidth={1.8} />
                </span>
                <span className="text-app text-[15px] font-semibold">
                  {t(`help.articles.${article.id}.title`)}
                </span>
                <span className="mt-auto flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                  <span className="text-primary flex items-center gap-1 text-[13px] font-medium whitespace-nowrap">
                    {t('studentPortal.help.viewGuide')} <ArrowRight size={14} />
                  </span>
                  <span className="student-help-step-chip">
                    {t('help.stepCount', { count: article.stepCount })}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {visible.length > 0 && (
        <section className="mt-10">
          <h2 className="student-help-heading">{t('studentPortal.help.faq')}</h2>
          <p className="text-app-muted mt-1 text-sm">{t('studentPortal.help.faqHint')}</p>
          <div className="mt-5 grid items-start gap-3 lg:grid-cols-2">
            {visible.map((article) => {
              const expanded = open === article.id
              return (
                <div key={article.id} className={`student-help-faq ${expanded ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpen(expanded ? null : article.id)}
                    className="flex w-full items-center gap-3 px-5 py-4 text-left"
                  >
                    <span className="text-app flex-1 text-[15px] font-medium">
                      {t(`help.articles.${article.id}.question`)}
                    </span>
                    <Plus
                      size={18}
                      className={`text-app-muted shrink-0 transition-transform ${expanded ? 'text-primary rotate-45' : ''}`}
                    />
                  </button>
                  {expanded && (
                    <div className="text-app-muted px-5 pb-4 text-sm leading-relaxed">
                      <p>{t(`help.articles.${article.id}.note`)}</p>
                      <button
                        type="button"
                        onClick={() => onSelect(article.id)}
                        className="student-home-link mt-2.5"
                      >
                        {t('studentPortal.help.viewGuide')}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

/** Cột hỗ trợ: tạo yêu cầu, hỏi trợ lý AI và những thứ cần chuẩn bị trước khi gửi. */
function HelpSidebar() {
  const { t } = useTranslation()
  return (
    <aside className="student-help-sidebar">
      <section className="student-help-support">
        <div className="flex items-center gap-3">
          <span className="student-help-topic-icon">
            <Headset size={24} strokeWidth={1.8} />
          </span>
          <h2 className="text-app text-lg font-bold">{t('studentPortal.help.supportTitle')}</h2>
        </div>
        <p className="text-app-muted mt-3 text-sm">{t('studentPortal.help.supportHint')}</p>
        <Link to={ROUTE_PATHS.studentRequests} className="student-help-primary">
          {t('studentPortal.help.createRequest')} <ArrowRight size={16} />
        </Link>
        <Link to={ROUTE_PATHS.studentChatAssistant} className="student-help-secondary">
          <Sparkles size={16} /> {t('studentPortal.help.askAssistant')}
        </Link>
        <Link to={ROUTE_PATHS.studentRequests} className="student-home-link mt-4">
          {t('studentPortal.help.myRequests')}
        </Link>
      </section>
      <section className="student-help-prepare">
        <h2 className="text-app text-base font-bold">{t('studentPortal.help.prepareTitle')}</h2>
        <ul className="mt-4 space-y-3">
          {[0, 1, 2].map((index) => (
            <li key={index} className="flex items-start gap-3 text-sm">
              <span className="student-help-check">
                <Check size={14} strokeWidth={3} />
              </span>
              <span className="text-app">{t(`help.prepareItems.${index}`)}</span>
            </li>
          ))}
        </ul>
        <p className="border-app-border text-app-muted mt-5 flex items-start gap-2.5 border-t pt-4 text-[13px]">
          <ShieldCheck size={18} className="text-primary shrink-0" />
          {t('help.privacy')}
        </p>
      </section>
    </aside>
  )
}
