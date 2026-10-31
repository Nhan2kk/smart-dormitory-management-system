import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { roomTypeApi, type RoomType } from '../api/room-type.api'
import { useAppStore } from '../../../app/store'
import { getErrorMessage } from '../../../common/services/interceptor'

export function useRoomTypes(keyword = '', status = '', page = 0) {
  const [types, setTypes] = useState<RoomType[]>([]),
    [total, setTotal] = useState(0),
    [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0),
    { notify } = useAppStore(),
    { t } = useTranslation()
  const reload = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    let active = true
    void roomTypeApi
      .search({ keyword, status, page })
      .then((result) => {
        if (active) {
          setTypes(result.content)
          setTotal(result.totalElements)
        }
      })
      .catch((error) => {
        if (active) notify(t(getErrorMessage(error)), 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [keyword, status, page, revision, notify, t])
  return { types, total, loading, reload }
}
