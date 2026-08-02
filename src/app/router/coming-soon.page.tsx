import { ArrowLeft, Construction } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { MAIN_NAVIGATION, REPORT_NAVIGATION } from './navigation.config'
import { ROUTE_PATHS } from './route.constants'

export function ComingSoonPage() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const item = [...MAIN_NAVIGATION, REPORT_NAVIGATION].find((entry) => entry.path === pathname)
  return (
    <div className="grid min-h-[65vh] place-items-center text-center">
      <div className="max-w-md">
        <div className="soft-primary mx-auto grid h-16 w-16 place-items-center rounded-2xl">
          <Construction size={28} />
        </div>
        <p className="text-primary mt-6 text-sm font-bold uppercase tracking-widest">
          {item ? t(item.labelKey) : t('common.managementSystem')}
        </p>
        <h1 className="text-app mt-2 text-[22px] font-bold">{t('common.comingSoon')}</h1>
        <p className="text-app-muted mt-3 leading-7">{t('common.comingSoonDescription')}</p>
        <Link
          className="bg-primary text-on-primary mt-7 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-semibold"
          to={ROUTE_PATHS.dashboard}
        >
          <ArrowLeft size={17} />
          {t('common.backDashboard')}
        </Link>
      </div>
    </div>
  )
}
