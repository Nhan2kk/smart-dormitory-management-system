import { UserRound } from 'lucide-react'
import { useState } from 'react'

/** Ảnh đại diện trong chat: có ảnh thì hiện ảnh; không có (hoặc ảnh lỗi) thì hiện chữ cái đầu. */
export function ChatAvatar({
  name,
  url,
  small = false,
}: {
  name: string
  url?: string | null
  small?: boolean
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const size = small ? 'size-7 text-[13px]' : 'size-10 text-[14px]'
  if (url && failedUrl !== url)
    return (
      <img
        src={url}
        alt=""
        aria-hidden="true"
        loading="lazy"
        onError={() => setFailedUrl(url)}
        className={`${size} shrink-0 rounded-full object-cover`}
      />
    )
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join('')
  return (
    <span
      aria-hidden="true"
      className={`bg-primary/10 text-primary grid shrink-0 place-items-center rounded-full font-semibold ${size}`}
    >
      {initials ? initials.toLocaleUpperCase() : <UserRound size={small ? 14 : 18} />}
    </span>
  )
}
