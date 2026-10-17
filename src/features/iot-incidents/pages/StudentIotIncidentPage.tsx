import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { httpClient } from '../../../common/services/axios'
import type { IotIncident } from '../../../common/types/iot-incident.type'
import { iotIncidentTypeLabel, localizeSystemText } from '../../../common/utils/system-text'
import { IotSeverityBadge, IotStatusBadge } from '../components/IotIncidentBadges'
import { formatDateTime } from '../../../common/utils/date'
import { PageSkeleton, Skeleton, SkeletonPanel } from '../../../common/components'

export function StudentIotIncidentPage() {
  const { id } = useParams()
  const { t } = useTranslation()
  const [incident, setIncident] = useState<IotIncident | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    void httpClient<IotIncident>('/student/iot-incidents/details', {
      method: 'POST',
      body: JSON.stringify({ id }),
    })
      .then((value) => {
        if (!cancelled) setIncident(value)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  // Đang tải: cả trang là khung chờ (liên kết quay lại, tiêu đề, thẻ chi tiết sự cố).
  if (!failed && !incident)
    return (
      <PageSkeleton className="app-scrollbar text-app h-full overflow-y-auto p-5">
        <Skeleton className="h-4 w-32" />
        <h1 className="mt-4 text-[22px] font-semibold">{t('iotIncidents.student.title')}</h1>
        <SkeletonPanel lines={6} title={false} className="mt-4" />
      </PageSkeleton>
    )

  return (
    <main className="app-scrollbar text-app h-full overflow-y-auto p-5">
      <Link to="/student/notifications" className="text-primary">
        {t('iotIncidents.student.back')}
      </Link>
      <h1 className="mt-4 text-[22px] font-semibold">{t('iotIncidents.student.title')}</h1>
      {failed && (
        <p className="soft-danger mt-4 rounded-xl p-4">{t('iotIncidents.student.loadFailed')}</p>
      )}
      {incident && (
        <div className="border-app-border bg-surface mt-4 space-y-3 rounded-xl border p-5">
          <p>
            <strong>{t('iotIncidents.student.room')}</strong> {incident.roomCode}
          </p>
          <p>
            <strong>{t('iotIncidents.student.type')}</strong>{' '}
            {iotIncidentTypeLabel(incident.type, t)}
          </p>
          <p className="flex items-center gap-2">
            <strong>{t('iotIncidents.student.severity')}</strong>
            <IotSeverityBadge severity={incident.severity} />
          </p>
          <p className="flex items-center gap-2">
            <strong>{t('iotIncidents.student.status')}</strong>
            <IotStatusBadge status={incident.status} />
          </p>
          <p>
            <strong>{t('iotIncidents.student.detectedAt')}</strong>{' '}
            {formatDateTime(incident.firstDetectedAt)}
          </p>
          {incident.reasons.length > 0 && (
            <div>
              <strong>{t('iotIncidents.student.reasons')}</strong>
              <ul className="mt-2 list-disc pl-5">
                {incident.reasons.map((reason, index) => (
                  <li key={index}>{localizeSystemText(reason, t)}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </main>
  )
}
