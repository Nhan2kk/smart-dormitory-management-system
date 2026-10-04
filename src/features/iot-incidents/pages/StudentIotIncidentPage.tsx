import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { httpClient } from '../../../common/services/axios'
import type { IotIncident } from '../../../common/types/iot-incident.type'
import { iotIncidentTypeLabel, localizeSystemText } from '../../../common/utils/system-text'
import { IotSeverityBadge, IotStatusBadge } from '../components/IotIncidentBadges'

export function StudentIotIncidentPage() {
  const { id } = useParams()
  const { t, i18n } = useTranslation()
  const [incident, setIncident] = useState<IotIncident | null>(null)
  const [failed, setFailed] = useState(false)
  const locale = i18n.resolvedLanguage === 'en' ? 'en-GB' : 'vi-VN'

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

  return (
    <main className="app-scrollbar text-app h-full overflow-y-auto p-5">
      <Link to="/student/notifications" className="text-primary">
        {t('iotIncidents.student.back')}
      </Link>
      <h1 className="mt-4 text-[22px] font-semibold">{t('iotIncidents.student.title')}</h1>
      {failed && (
        <p className="soft-danger mt-4 rounded-xl p-4">{t('iotIncidents.student.loadFailed')}</p>
      )}
      {!failed && !incident && <p className="mt-4">{t('iotIncidents.student.loading')}</p>}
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
            {new Date(incident.firstDetectedAt).toLocaleString(locale)}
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
