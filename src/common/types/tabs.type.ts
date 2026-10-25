import type { ButtonHTMLAttributes } from 'react'

export type TabButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-selected'> & {
  active: boolean
}
