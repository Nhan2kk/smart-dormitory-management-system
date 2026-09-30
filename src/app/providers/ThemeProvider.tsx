import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext } from '../store/theme.store'
import { getAutomaticCanvasColor, getSidebarShades } from '../store/appearance.utils'
import type { Appearance, Theme } from '../../common/types'
const STORAGE_KEY = 'smart-dorm.theme'
const APPEARANCE_STORAGE_KEY = 'smart-dorm.appearance'
const DEFAULT_APPEARANCE: Appearance = {
  sidebarColor: '#0d1e4c',
  sidebarGradient: false,
  sidebarGradientStart: null,
  sidebarGradientEnd: null,
  lightCanvas: null,
  darkCanvas: null,
  lightText: null,
  darkText: null,
}
const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)

function getInitialAppearance(): Appearance {
  try {
    const saved = JSON.parse(
      localStorage.getItem(APPEARANCE_STORAGE_KEY) ?? 'null',
    ) as Partial<Appearance> | null
    if (!saved || typeof saved !== 'object') return DEFAULT_APPEARANCE
    return {
      sidebarColor: isHexColor(saved.sidebarColor)
        ? saved.sidebarColor
        : DEFAULT_APPEARANCE.sidebarColor,
      sidebarGradient: typeof saved.sidebarGradient === 'boolean' ? saved.sidebarGradient : false,
      sidebarGradientStart: isHexColor(saved.sidebarGradientStart)
        ? saved.sidebarGradientStart
        : null,
      sidebarGradientEnd: isHexColor(saved.sidebarGradientEnd) ? saved.sidebarGradientEnd : null,
      lightCanvas: isHexColor(saved.lightCanvas) ? saved.lightCanvas : null,
      darkCanvas: isHexColor(saved.darkCanvas) ? saved.darkCanvas : null,
      lightText: isHexColor(saved.lightText) ? saved.lightText : null,
      darkText: isHexColor(saved.darkText) ? saved.darkText : null,
    }
  } catch {
    return DEFAULT_APPEARANCE
  }
}

function getInitialTheme(): Theme {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [appearance, setAppearance] = useState<Appearance>(getInitialAppearance)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(STORAGE_KEY, theme)
  }, [theme])
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--app-sidebar-color', appearance.sidebarColor)
    const sidebarShades = getSidebarShades(appearance.sidebarColor)
    root.style.setProperty('--app-sidebar-dark', sidebarShades.start)
    root.style.setProperty(
      '--app-sidebar-gradient-start',
      appearance.sidebarGradientStart ?? sidebarShades.start,
    )
    root.style.setProperty(
      '--app-sidebar-gradient-end',
      appearance.sidebarGradientEnd ?? sidebarShades.end,
    )
    root.dataset.sidebarGradient = String(appearance.sidebarGradient)
    const canvas =
      (theme === 'light' ? appearance.lightCanvas : appearance.darkCanvas) ??
      getAutomaticCanvasColor(appearance.sidebarColor, theme)
    root.style.setProperty('--app-color-canvas', canvas)
    const selectedText = theme === 'light' ? appearance.lightText : appearance.darkText
    if (selectedText) {
      root.style.setProperty('--app-color-text', selectedText)
      root.style.setProperty(
        '--app-color-text-muted',
        `color-mix(in srgb, ${selectedText} 78%, var(--color-canvas))`,
      )
    } else {
      root.style.removeProperty('--app-color-text')
      root.style.removeProperty('--app-color-text-muted')
    }
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(appearance))
  }, [appearance, theme])
  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme: () => setTheme((current) => (current === 'light' ? 'dark' : 'light')),
      appearance,
      setAppearance,
      resetAppearance: () => {
        setTheme('light')
        setAppearance(DEFAULT_APPEARANCE)
      },
    }),
    [theme, appearance],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
