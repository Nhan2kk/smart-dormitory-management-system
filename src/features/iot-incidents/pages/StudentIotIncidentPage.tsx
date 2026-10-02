import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { httpClient } from '../../../common/services/axios'
import type { IotIncident } from '../../../common/types/iot-incident.type'

export function StudentIotIncidentPage() {
  const { id } = useParams()
  const [incident, setIncident] = useState<IotIncident | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!id) return
    let cancelled = false
    void httpClient<IotIncident>('/student/iot-incidents/details', {
      method: 'POST', body: JSON.stringify({ id }),
    }).then((value) => { if (!cancelled) setIncident(value) })
      .catch(() => { if (!cancelled) setError('Không thể xem sự cố này.') })
    return () => { cancelled = true }
  }, [id])

  return <main className="app-scrollbar h-full overflow-y-auto p-5 text-app">
    <Link to="/student/notifications" className="text-primary">← Thông báo</Link>
    <h1 className="mt-4 text-[22px] font-semibold">Chi tiết cảnh báo phòng</h1>
    {error && <p className="mt-4 soft-danger rounded-xl p-4">{error}</p>}
    {!error && !incident && <p className="mt-4">Đang tải sự cố...</p>}
    {incident && <div className="border-app-border bg-surface mt-4 space-y-3 rounded-xl border p-5">
      <p><strong>Phòng:</strong> {incident.roomCode}</p>
      <p><strong>Loại sự cố:</strong> {incident.type}</p>
      <p><strong>Mức độ:</strong> {incident.severity}</p>
      <p><strong>Trạng thái:</strong> {incident.status}</p>
      <p><strong>Phát hiện:</strong> {new Date(incident.firstDetectedAt).toLocaleString('vi-VN')}</p>
      {incident.reasons.length > 0 && <div><strong>Nguyên nhân nhận diện:</strong>
        <ul className="mt-2 list-disc pl-5">{incident.reasons.map((reason, index) => <li key={index}>{reason}</li>)}</ul>
      </div>}
    </div>}
  </main>
}
