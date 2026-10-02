import type { ReactNode } from 'react'

type PageLayoutProps = {
  children: ReactNode
}

/**
 * Shared viewport for every authenticated admin and student page.
 * Page components remain responsible for their own header actions and content.
 */
export function PageLayout({ children }: PageLayoutProps) {
  return (
    <main className="app-scrollbar min-h-0 w-full flex-1 overflow-y-auto px-2.5 pb-2.5 [&>div]:!gap-0 [&>section]:!gap-0 [&_h1]:mt-0 [&_h1]:text-[20px] [&_h1]:leading-7 [&>div>header]:py-2 [&>section>header]:py-2 [&>div>h1]:py-2 [&>section>h1]:py-2 [&>div>div:has(>h1)]:py-2 [&>section>div:has(>h1)]:py-2 [&>div>div:has(>div>h1)]:py-2 [&>section>div:has(>div>h1)]:py-2 [&_.gap-3]:gap-2 [&_.gap-4]:gap-2 [&_.gap-5]:gap-2 [&_.gap-6]:gap-2">
      {children}
    </main>
  )
}
