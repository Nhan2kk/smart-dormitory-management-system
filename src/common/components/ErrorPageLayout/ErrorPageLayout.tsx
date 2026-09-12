import { ArrowLeft, House } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useTheme } from '../../../app/store/theme.store'
import type { ErrorPageLayoutProps } from '../../types/error-page.type'

export function ErrorPageLayout({
  code,
  title,
  description,
  lightImage,
  darkImage,
  imageAlt,
  homePath,
  homeLabel,
  backLabel,
}: ErrorPageLayoutProps) {
  const navigate = useNavigate()
  const { theme } = useTheme()
  const image = theme === 'dark' ? darkImage : lightImage

  return (
    <div className="bg-canvas app-scrollbar flex min-h-full items-center justify-center overflow-y-auto p-5 text-center">
      <section className="flex w-full max-w-4xl flex-col items-center">
        <img
          key={`${code}-${theme}`}
          src={image}
          alt={imageAlt}
          className="max-h-[52vh] w-full max-w-2xl object-contain"
        />
        <h1 className="text-app mt-3 text-[22px] font-semibold">{title}</h1>
        <p className="text-app-muted mt-2 max-w-xl text-[13px] leading-5">{description}</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={homePath}
            className="bg-primary text-on-primary inline-flex items-center gap-2 rounded-lg px-4 py-2.5 font-semibold transition-opacity hover:opacity-90"
          >
            <House size={17} />
            {homeLabel}
          </Link>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="border-app-border bg-surface text-app interactive-muted inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 font-semibold"
          >
            <ArrowLeft size={17} />
            {backLabel}
          </button>
        </div>
      </section>
    </div>
  )
}
