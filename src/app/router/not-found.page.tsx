import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../store/auth.store'
import { ErrorPageLayout } from '../../common/components/ErrorPageLayout'
import notFoundLight from '../../assets/images/error-pages/404-light.png'
import notFoundDark from '../../assets/images/error-pages/404-dark.png'
import { ROUTE_PATHS } from './route.constants'

export function NotFoundPage() {
  const { t } = useTranslation()
  const { user, isAuthenticated } = useAuthStore()
  const home = !isAuthenticated
    ? ROUTE_PATHS.login
    : user?.role === 'STUDENT'
      ? ROUTE_PATHS.studentHome
      : user?.role === 'EMPLOYEE'
        ? ROUTE_PATHS.notifications
        : ROUTE_PATHS.dashboard

  return (
    <ErrorPageLayout
      code={404}
      title={t('common.notFound')}
      description={t('common.notFoundDescription')}
      lightImage={notFoundLight}
      darkImage={notFoundDark}
      imageAlt={t('common.notFound')}
      homePath={home}
      homeLabel={t('common.backHome')}
      backLabel={t('common.backPrevious')}
    />
  )
}
