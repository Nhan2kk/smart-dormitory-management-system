import { UserRound } from 'lucide-react'

export function ChatAvatar({ name, small = false }: { name: string; small?: boolean }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((part) => part[0])
    .join('')
  return (
    <span
      aria-hidden="true"
      className={`bg-primary/10 text-primary grid shrink-0 place-items-center rounded-full font-semibold ${small ? 'size-7 text-[13px]' : 'size-10 text-[14px]'}`}
    >
      {initials ? initials.toLocaleUpperCase() : <UserRound size={small ? 14 : 18} />}
    </span>
  )
}
