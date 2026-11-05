import { Mail, MapPin, Phone } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import logo from '../../../assets/images/logo.png'
import { ROUTE_PATHS } from '../../../app/router/route.constants'

const STUDENT_LINKS = [
  { labelKey: 'common.registerDorm', path: ROUTE_PATHS.studentRegisterDorm },
  { labelKey: 'common.utilities', path: ROUTE_PATHS.studentUtilities },
  { labelKey: 'common.debts', path: ROUTE_PATHS.studentDebts },
  { labelKey: 'common.residencyRecord', path: ROUTE_PATHS.studentResidencyRecord },
]

const SUPPORT_LINKS = [
  { labelKey: 'common.help', path: ROUTE_PATHS.studentHelp },
  { labelKey: 'common.myRequests', path: ROUTE_PATHS.studentRequests },
  { labelKey: 'common.chatAssistant', path: ROUTE_PATHS.studentChatAssistant },
  { labelKey: 'common.notificationInbox', path: ROUTE_PATHS.studentNotifications },
]

/** Chân trang: thương hiệu và liên hệ ban quản lý, hai cột liên kết nhanh và dòng bản quyền. */
export function StudentPortalFooter() {
  const { t } = useTranslation()
  const email = t('studentPortal.footer.email')
  const address = t('studentPortal.footer.address')
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
  return (
    <footer className="student-portal-footer mt-auto shrink-0">
      <div className="student-portal-shell grid grid-cols-2 gap-x-6 gap-y-8 py-9 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="col-span-2 lg:col-span-1">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-11 w-11 object-contain" />
            <div>
              <p className="text-xl leading-6 font-extrabold tracking-tight">
                {t('studentPortal.brand')}
              </p>
              <p className="text-xs opacity-85">{t('studentPortal.tagline')}</p>
            </div>
          </div>
          <p className="mt-5 text-sm font-bold">{t('studentPortal.footer.office')}</p>
          <ul className="mt-2.5 space-y-2.5 text-[13px]">
            <li className="flex items-start gap-2.5">
              <MapPin size={17} className="mt-0.5 shrink-0 opacity-90" />
              <span>
                {address} ·{' '}
                <a
                  href={mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  {t('studentPortal.footer.viewMap')}
                </a>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <Phone size={17} className="mt-0.5 shrink-0 opacity-90" />
              <span>
                <span className="font-semibold">{t('studentPortal.footer.hotline')}</span>
                <span className="opacity-80"> · {t('studentPortal.footer.hours')}</span>
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail size={17} className="shrink-0 opacity-90" />
              <a href={`mailto:${email}`} className="underline">
                {email}
              </a>
            </li>
          </ul>
        </div>
        <FooterColumn title={t('studentPortal.footer.students')} links={STUDENT_LINKS} />
        <FooterColumn title={t('studentPortal.footer.support')} links={SUPPORT_LINKS} />
      </div>
      <div className="border-t border-white/15">
        <div className="student-portal-shell flex flex-col gap-2 py-3.5 text-xs opacity-80 sm:flex-row sm:items-center sm:justify-between">
          <span>{t('studentPortal.footer.rights', { year: new Date().getFullYear() })}</span>
          <span className="flex gap-4">
            <Link to={ROUTE_PATHS.studentRegulations} className="hover:underline">
              {t('studentPortal.footer.regulations')}
            </Link>
            <Link to={ROUTE_PATHS.studentRequests} className="hover:underline">
              {t('studentPortal.footer.contact')}
            </Link>
          </span>
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({
  title,
  links,
}: {
  title: string
  links: Array<{ labelKey: string; path: string }>
}) {
  const { t } = useTranslation()
  return (
    <div>
      <p className="text-sm font-bold">{title}</p>
      <span className="mt-2 mb-3.5 block h-0.5 w-8 rounded-full bg-white/60" />
      <ul className="space-y-2.5 text-[13px]">
        {links.map((link) => (
          <li key={link.path}>
            <Link to={link.path} className="opacity-90 hover:underline hover:opacity-100">
              {t(link.labelKey)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
