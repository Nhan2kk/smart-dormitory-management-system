import { useLocation, useNavigate } from 'react-router'

/** Navigation state của trang trợ giúp: bài đang mở được giữ trong history state, không lộ lên URL. */
export interface HelpLocationState {
  topic?: string
}

/**
 * Bài hướng dẫn đang mở trên trang trợ giúp.
 * Mỗi lần mở bài là một mục history (nút Back của trình duyệt vẫn quay về danh sách),
 * nhưng mã bài nằm trong location.state nên đường dẫn luôn chỉ là /help.
 */
export function useHelpTopic() {
  const location = useLocation()
  const navigate = useNavigate()
  const topic = (location.state as HelpLocationState | null)?.topic ?? null
  const select = (id: string) =>
    void navigate(location.pathname, { state: { topic: id } satisfies HelpLocationState })
  const back = () => void navigate(location.pathname, { state: {} satisfies HelpLocationState })
  return { topic, select, back }
}
