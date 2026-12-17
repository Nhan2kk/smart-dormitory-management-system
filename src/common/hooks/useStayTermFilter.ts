import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore } from '../../app/store'
import type { DropdownOption } from '../components/Dropdown/Dropdown'
import { stayTermFilterApi } from '../services/stay-term-filter.api'
import { getErrorMessage } from '../services/interceptor'
import type { StayTermFilterTerm } from '../types'
import { localizeSystemText } from '../utils/system-text'

/** Khoảng ngày yyyy-MM-dd gửi lên API; bỏ trống đầu nào thì không giới hạn đầu đó. */
export type DateRange = { from?: string; to?: string }

/**
 * Ô lọc kỳ lưu trú dùng chung cho các màn quản lý. Tải danh sách kỳ một lần khi mở màn rồi gọi
 * `onDefault` với kỳ chọn sẵn (kỳ đang diễn ra, không có thì kỳ đã kết thúc gần nhất; '' = mọi kỳ).
 * Màn hình chờ `ready` mới tải danh sách để không tải toàn bộ dữ liệu rồi tải lại theo kỳ.
 */
export function useStayTermFilter(
  onDefault: (stayTermId: string, terms: StayTermFilterTerm[]) => void,
) {
  const { t } = useTranslation()
  const { notify } = useAppStore()
  const [terms, setTerms] = useState<StayTermFilterTerm[]>([])
  const [ready, setReady] = useState(false)

  // `onDefault` là hàm mới mỗi lần render; chỉ gọi đúng một lần sau khi tải xong.
  const applyDefault = useRef(onDefault)
  const defaultApplied = useRef(false)
  useLayoutEffect(() => {
    applyDefault.current = onDefault
  })

  useEffect(() => {
    let active = true
    stayTermFilterApi
      .options()
      .then((data) => {
        if (!active) return
        setTerms(data.terms)
        // Tải lại (vd. đổi ngôn ngữ) không ghi đè kỳ người dùng đang chọn.
        if (defaultApplied.current) return
        defaultApplied.current = true
        applyDefault.current(data.defaultStayTerm ?? '', data.terms)
      })
      .catch((error: unknown) => {
        // Không tải được kỳ thì vẫn cho xem danh sách, với mọi kỳ.
        if (active) notify(localizeSystemText(getErrorMessage(error), t), 'error')
      })
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [notify, t])

  const find = useCallback((id: string) => terms.find((term) => term.id === id), [terms])

  const options = useMemo<DropdownOption[]>(
    () => [
      { value: '', label: t(ready ? 'stayTermFilter.all' : 'common.loading') },
      ...terms.map((term) => ({
        value: term.id,
        label:
          term.status === 'IN_TERM' ? t('stayTermFilter.current', { name: term.name }) : term.name,
      })),
    ],
    [ready, t, terms],
  )

  /**
   * Giao khoảng ngày người dùng chọn với khoảng ngày của kỳ, cho các API chỉ nhận từ ngày – đến ngày.
   * Không chọn kỳ thì giữ nguyên khoảng ngày người dùng chọn.
   */
  const dateRange = useCallback(
    (id: string, fromDate: string, toDate: string): DateRange => {
      const term = find(id)
      const from = term && (!fromDate || fromDate < term.startDate) ? term.startDate : fromDate
      const to = term && (!toDate || toDate > term.endDate) ? term.endDate : toDate
      return { from: from || undefined, to: to || undefined }
    },
    [find],
  )

  return { ready, options, dateRange }
}

/** Kết quả của {@link useStayTermFilter}, truyền cho {@link StayTermDropdown}. */
export type StayTermFilter = ReturnType<typeof useStayTermFilter>
