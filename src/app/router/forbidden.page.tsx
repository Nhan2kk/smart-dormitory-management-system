import { useTranslation } from 'react-i18next'
import { ErrorPageLayout } from '../../common/components/ErrorPageLayout'
import forbiddenLight from '../../assets/images/error-pages/403-light.png'
import forbiddenDark from '../../assets/images/error-pages/403-dark.png'
import { useAuthStore } from '../store/auth.store'
import { ROUTE_PATHS } from './route.constants'

export function ForbiddenPage() {
  const { t } = useTranslation()
  const { user } = useAuthStore()
  const home =
    user?.role === 'STUDENT'
      ? ROUTE_PATHS.studentHome
      : user?.role === 'EMPLOYEE'
        ? ROUTE_PATHS.notifications
        : ROUTE_PATHS.dashboard

  return (
    <ErrorPageLayout
      code={403}
      title={t('common.forbiddenTitle')}
      description={t('common.forbiddenDescription')}
      lightImage={forbiddenLight}
      darkImage={forbiddenDark}
      imageAlt={t('common.forbiddenTitle')}
      homePath={home}
      homeLabel={t('common.backHome')}
      backLabel={t('common.backPrevious')}
    />
  )
}
