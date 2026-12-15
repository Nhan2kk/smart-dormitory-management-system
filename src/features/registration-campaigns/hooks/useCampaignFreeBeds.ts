import { useEffect, useState } from 'react'
import { registrationCampaignApi, type CampaignFreeBeds } from '../api/registration-campaign.api'

/**
 * Số giường còn trống theo tòa cho đợt bắt đầu ở ngày {@code stayStartDate} ('' = hiện tại). Đổi ngày thì tải lại; kết
 * quả của lần tải cũ về muộn bị bỏ qua. `buildings` giữ danh sách gần nhất để vẽ form, chỉ dùng số khi `ready`.
 */
export function useCampaignFreeBeds(stayStartDate: string) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; failed: boolean } | null>(null)
  const [buildings, setBuildings] = useState<CampaignFreeBeds['buildings']>([])
  const key = `${stayStartDate}#${attempt}`

  useEffect(() => {
    let active = true
    registrationCampaignApi
      .freeBeds(stayStartDate)
      .then((response) => {
        if (!active) return
        setBuildings(response.buildings)
        setResult({ key, failed: false })
      })
      .catch(() => {
        if (active) setResult({ key, failed: true })
      })
    return () => {
      active = false
    }
  }, [key, stayStartDate])

  const settled = result?.key === key
  return {
    buildings,
    loading: !settled,
    failed: settled && result.failed,
    ready: settled && !result.failed,
    retry: () => setAttempt((value) => value + 1),
  }
}
