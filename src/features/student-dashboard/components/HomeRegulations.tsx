import { ExternalLink, FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ROUTE_PATHS } from '../../../app/router/route.constants'
import { Skeleton } from '../../../common/components/Motion'
import { FilePreviewLink } from '../../../common/components/FilePreview/FilePreview'
import { formatDate } from '../../../common/utils/date'
import type { StudentRegulation } from '../../regulations/api/student-regulation.api'
import { readableRegulationTitle } from '../../regulations/utils/regulation-title'
import { SectionTitle } from './HomeKeyDates'

/** Các văn bản nội quy đã công bố; bấm vào xem trước và tải về với tên tệp gốc. */
export function HomeRegulations({
  items,
  loading,
}: {
  items: StudentRegulation[]
  loading: boolean
}) {
  const { t } = useTranslation()
  return (
    <section className="student-home-card flex flex-col p-5">
      <SectionTitle
        title={t('studentPortal.home.regulations.title')}
        hint={t('studentPortal.home.regulations.hint')}
        action={
          <Link to={ROUTE_PATHS.studentRegulations} className="student-home-link shrink-0">
            {t('studentPortal.home.viewAll')}
          </Link>
        }
      />
      {loading ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-[68px] w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <p className="text-app-muted my-auto py-6 text-center text-sm">
          {t('studentPortal.home.regulations.empty')}
        </p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {items.map((item) => {
            const body = (
              <>
                <span className="student-home-doc-icon">
                  <FileText size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-app line-clamp-2 block text-sm leading-5 font-semibold">
                    {readableRegulationTitle(item.title)}
                  </span>
                  <span className="text-app-muted block truncate text-xs">
                    {item.categoryName || t('studentPortal.home.regulations.general')}
                    {item.updatedAt &&
                      ` · ${t('studentPortal.home.regulations.updated', { date: formatDate(item.updatedAt) })}`}
                  </span>
                </span>
                {item.fileUrl && <ExternalLink size={15} className="text-app-muted shrink-0" />}
              </>
            )
            return (
              <li key={item.id}>
                {item.fileUrl ? (
                  <FilePreviewLink
                    href={item.fileUrl}
                    fileName={item.originalFilename || item.title}
                    mimeType={item.contentType || undefined}
                    title={t('studentPortal.home.regulations.open')}
                    className="student-home-doc"
                  >
                    {body}
                  </FilePreviewLink>
                ) : (
                  <span className="student-home-doc">{body}</span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
