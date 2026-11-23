/**
 * Ba chấm nhảy lần lượt, báo bên kia đang soạn / trợ lý đang trả lời. `label` đọc cho trình đọc màn hình.
 */
export function TypingDots({ label, className = '' }: { label: string; className?: string }) {
  return (
    <span role="status" aria-label={label} className={`inline-flex items-center gap-1 ${className}`}>
      {[0, 160, 320].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          className="bg-current size-1.5 animate-bounce rounded-full opacity-70"
          style={{ animationDelay: `${delay}ms`, animationDuration: '1s' }}
        />
      ))}
    </span>
  )
}
