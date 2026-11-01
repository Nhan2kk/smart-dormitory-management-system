/** Tiêu đề khu vực đặt giữa trang: cỡ vừa, màu chính của hệ thống, kèm mô tả ngắn (nếu có). */
export function EditorialHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="student-home-editorial-head">
      <h2 className="text-primary text-[22px] leading-tight font-bold tracking-tight">{title}</h2>
      {subtitle && <p className="text-app-muted mx-auto mt-1.5 max-w-xl text-sm">{subtitle}</p>}
    </header>
  )
}
