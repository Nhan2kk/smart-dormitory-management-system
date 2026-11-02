import { useState } from 'react'

/** Ảnh đại diện sinh viên; không có ảnh (hoặc ảnh lỗi) thì hiện chữ cái đầu của hai từ cuối trong tên. */
export function StudentAvatar({
  name,
  url,
  size = 'h-10 w-10',
  className = '',
}: {
  name: string
  url?: string | null
  size?: string
  className?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()
  return url && failedUrl !== url ? (
    <img
      src={url}
      alt={name}
      onError={() => setFailedUrl(url)}
      className={`${size} shrink-0 rounded-full object-cover ${className}`}
    />
  ) : (
    <span
      aria-hidden
      className={`soft-primary grid ${size} shrink-0 place-items-center rounded-full text-[13px] font-bold ${className}`}
    >
      {initials || 'SV'}
    </span>
  )
}
