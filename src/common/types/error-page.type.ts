import type { ReactNode } from 'react'
import type { AppRoutePath } from './app.type'

export type ErrorPageLayoutProps = {
  code: 403 | 404
  title: ReactNode
  description: ReactNode
  lightImage: string
  darkImage: string
  imageAlt: string
  homePath: AppRoutePath
  homeLabel: ReactNode
  backLabel: ReactNode
}
