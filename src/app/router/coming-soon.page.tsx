import { ArrowLeft, Rocket, Sparkles, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from './route.constants'

function ComingSoonIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto h-[240px] w-full max-w-[420px] sm:h-[268px]"
    >
      <div className="bg-secondary/15 absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-[252px] sm:w-[252px]" />
      <div className="bg-accent/10 absolute left-[22%] top-[24%] h-28 w-28 rounded-full sm:h-36 sm:w-36" />
      <div className="bg-secondary/10 absolute right-[10%] top-[12%] h-24 w-24 rounded-full sm:h-32 sm:w-32" />

      <div className="border-secondary/70 absolute left-1/2 top-1/2 h-[126px] w-[360px] -translate-x-1/2 -translate-y-1/2 -rotate-6 rounded-[50%] border sm:w-[410px]" />
      <div className="border-accent/40 absolute left-1/2 top-1/2 h-[164px] w-[292px] -translate-x-1/2 -translate-y-1/2 rotate-12 rounded-[50%] border" />

      <Sparkles className="text-accent absolute left-[9%] top-[14%]" size={28} strokeWidth={2.2} />
      <Star
        className="text-secondary absolute right-[8%] top-[48%] fill-current"
        size={22}
        strokeWidth={1.8}
      />
      <Star
        className="text-secondary absolute left-[3%] top-[44%] fill-current"
        size={15}
        strokeWidth={1.8}
      />

      <div className="surface-card absolute left-1/2 top-[52%] z-10 h-[166px] w-[286px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl sm:h-[182px] sm:w-[320px]">
        <div className="border-app-border bg-surface-muted flex h-8 items-center gap-1.5 border-b px-3">
          <span className="bg-primary h-2 w-2 rounded-full" />
          <span className="bg-secondary h-2 w-2 rounded-full" />
          <span className="bg-accent h-2 w-2 rounded-full" />
        </div>
        <div className="flex flex-col items-center pt-4 sm:pt-5">
          <div className="bg-primary text-on-primary grid h-[68px] w-[68px] place-items-center rounded-2xl shadow-lg sm:h-[76px] sm:w-[76px]">
            <Rocket className="fill-current" size={36} strokeWidth={1.8} />
          </div>
          <span className="bg-secondary/35 mt-4 h-3 w-36 rounded-full sm:w-40" />
          <span className="bg-secondary/20 mt-2 h-2.5 w-24 rounded-full" />
        </div>
      </div>

      <div className="absolute bottom-2 left-[3%] z-20 flex items-end sm:left-[5%]">
        <span className="bg-surface border-app-border h-14 w-14 rounded-full border" />
        <span className="bg-surface border-app-border -ml-6 h-[72px] w-[72px] rounded-full border" />
        <span className="bg-surface border-app-border -ml-7 h-12 w-20 rounded-full border" />
      </div>
      <div className="absolute bottom-0 right-[1%] z-20 flex items-end sm:right-[3%]">
        <span className="bg-surface border-app-border h-12 w-16 rounded-full border" />
        <span className="bg-surface border-app-border -ml-6 h-[68px] w-[68px] rounded-full border" />
        <span className="bg-surface border-app-border -ml-6 h-12 w-20 rounded-full border" />
      </div>
    </div>
  )
}

export function ComingSoonPage() {
  const { t } = useTranslation()

  return (
    <section className="grid min-h-full place-items-center overflow-hidden py-4 text-center sm:py-6">
      <div className="w-full max-w-xl">
        <ComingSoonIllustration />
        <p className="text-primary mt-5 text-[13px] font-bold uppercase tracking-[0.2em]">
          {t('common.newFeature')}
        </p>
        <h1 className="text-app mt-2 text-[28px] font-semibold leading-tight sm:text-[32px]">
          {t('common.comingSoon')}
        </h1>
        <p className="text-app-muted mx-auto mt-3 max-w-md text-sm leading-6">
          {t('common.comingSoonDescription')}
        </p>
        <Link
          className="bg-primary text-on-primary focus-token mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold transition-transform hover:-translate-y-0.5"
          to={ROUTE_PATHS.dashboard}
        >
          <ArrowLeft size={17} />
          {t('common.backDashboard')}
        </Link>
      </div>
    </section>
  )
}
