import type { ReactNode } from 'react'

type PageLayoutProps = {
  children: ReactNode
}

/**
 * Shared viewport for every authenticated admin and student page.
 * Page components remain responsible for their own header actions and content.
 */
// Header mọi trang: pt-2, pb-0; cao tối thiểu 48px (thay cho h-14 cố định) để tiêu đề các trang thẳng hàng.
export function PageLayout({ children }: PageLayoutProps) {
  return (
    <main className="app-scrollbar app-content-scale min-h-0 w-full flex-1 overflow-y-auto px-2.5 pb-2.5 [&>div]:!gap-2 [&>section]:!gap-2 [&_h1]:mt-0 [&_h1]:text-[20px] [&_h1]:leading-7 [&>div>header]:pt-2 [&>div>header]:!pb-0 [&>div>header]:!h-auto [&>div>header]:min-h-12 [&>section>header]:pt-2 [&>section>header]:!pb-0 [&>section>header]:!h-auto [&>section>header]:min-h-12 [&>div>h1]:pt-2 [&>div>h1]:!pb-0 [&>div>h1]:!h-auto [&>div>h1]:min-h-12 [&>section>h1]:pt-2 [&>section>h1]:!pb-0 [&>section>h1]:!h-auto [&>section>h1]:min-h-12 [&>div>div:has(>h1)]:pt-2 [&>div>div:has(>h1)]:!pb-0 [&>div>div:has(>h1)]:!h-auto [&>div>div:has(>h1)]:min-h-12 [&>section>div:has(>h1)]:pt-2 [&>section>div:has(>h1)]:!pb-0 [&>section>div:has(>h1)]:!h-auto [&>section>div:has(>h1)]:min-h-12 [&>div>div:has(>div>h1)]:pt-2 [&>div>div:has(>div>h1)]:!pb-0 [&>div>div:has(>div>h1)]:!h-auto [&>div>div:has(>div>h1)]:min-h-12 [&>section>div:has(>div>h1)]:pt-2 [&>section>div:has(>div>h1)]:!pb-0 [&>section>div:has(>div>h1)]:!h-auto [&>section>div:has(>div>h1)]:min-h-12 [&_.gap-3]:gap-2 [&_.gap-4]:gap-2 [&_.gap-5]:gap-2 [&_.gap-6]:gap-2">
      {children}
    </main>
  )
}
