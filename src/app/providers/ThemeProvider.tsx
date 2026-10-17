import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ThemeContext } from '../store/theme.store'
import { getAutomaticCanvasColor, getSidebarShades } from '../store/appearance.utils'
import type { Appearance, FontFamilyOption, FontSizeOption, Theme } from '../../common/types'
import '../preferences.css'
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
  fontFamily: 'inter',
  fontSize: 'medium',
  animations: true,
  glass: true,
  gradients: true,
  hoverEffects: true,
  highContrast: false,
  reduceMotion: false,
  readableFont: false,
  strongFocus: false,
}
const FONT_FAMILIES: FontFamilyOption[] = ['inter', 'be-vietnam', 'roboto']
const FONT_SIZES: FontSizeOption[] = ['small', 'medium', 'large']
/** Tỉ lệ thu phóng nội dung trang theo cỡ chữ đã chọn. */
const FONT_SCALE: Record<FontSizeOption, number> = { small: 0.92, medium: 1, large: 1.1 }
const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback)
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
      fontFamily: FONT_FAMILIES.includes(saved.fontFamily as FontFamilyOption)
        ? (saved.fontFamily as FontFamilyOption)
        : DEFAULT_APPEARANCE.fontFamily,
      fontSize: FONT_SIZES.includes(saved.fontSize as FontSizeOption)
        ? (saved.fontSize as FontSizeOption)
        : DEFAULT_APPEARANCE.fontSize,
      animations: flag(saved.animations, true),
      glass: flag(saved.glass, true),
      gradients: flag(saved.gradients, true),
      hoverEffects: flag(saved.hoverEffects, true),
      highContrast: flag(saved.highContrast, false),
      reduceMotion: flag(saved.reduceMotion, false),
      readableFont: flag(saved.readableFont, false),
      strongFocus: flag(saved.strongFocus, false),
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
    // Typography, hiệu ứng và khả năng truy cập: CSS trong preferences.css đọc các thuộc tính này.
    root.dataset.font = appearance.fontFamily
    root.dataset.fontSize = appearance.fontSize
    root.style.setProperty('--ui-scale', String(FONT_SCALE[appearance.fontSize]))
    root.dataset.animations = String(appearance.animations)
    root.dataset.glass = String(appearance.glass)
    root.dataset.gradients = String(appearance.gradients)
    root.dataset.hover = String(appearance.hoverEffects)
    root.dataset.contrast = appearance.highContrast ? 'high' : 'normal'
    root.dataset.reduceMotion = String(appearance.reduceMotion)
    root.dataset.readableFont = String(appearance.readableFont)
    root.dataset.strongFocus = String(appearance.strongFocus)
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
