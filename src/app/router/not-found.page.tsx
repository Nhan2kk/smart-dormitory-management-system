import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from './route.constants'

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="grid min-h-[65vh] place-items-center text-center">
      <div>
        <p className="text-primary text-7xl font-black opacity-20">404</p>
        <h1 className="text-app mt-2 text-[22px] font-bold">{t('common.notFound')}</h1>
        <p className="text-app-muted mt-2">{t('common.notFoundDescription')}</p>
        <Link
          className="bg-primary text-on-primary mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold"
          to={ROUTE_PATHS.dashboard}
        >
          <ArrowLeft size={17} />
          {t('common.backDashboard')}
        </Link>
      </div>
    </div>
  )
}
