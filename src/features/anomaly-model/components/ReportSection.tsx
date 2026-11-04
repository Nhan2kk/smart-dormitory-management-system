import type { ReactNode } from 'react'

/** Khung một mục trong báo cáo độ tin cậy (tiêu đề + nội dung). */
export function ReportSection({
  title,
  hint,
  children,
}: {
  title: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="border-app-border bg-surface flex min-w-0 flex-col rounded-xl border p-4">
      <h2 className="text-app mb-3 text-sm font-semibold">{title}</h2>
      {children}
      {hint && <p className="text-app-muted mt-2 text-[13px]">{hint}</p>}
    </section>
  )
}
