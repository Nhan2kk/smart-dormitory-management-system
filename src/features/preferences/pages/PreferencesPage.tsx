import {
  ArrowLeftRight,
  Check,
  Languages,
  LayoutDashboard,
  Moon,
  Palette,
  RotateCcw,
  Sun,
  Type,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/store/theme.store'
import { getAutomaticCanvasColor, getSidebarShades } from '../../../app/store/appearance.utils'

const SIDEBAR_COLORS = [
  '#0d1e4c',
  '#1d4ed8',
  '#0f766e',
  '#15803d',
  '#7c3aed',
  '#be185d',
  '#c2410c',
  '#334155',
]
const LIGHT_BACKGROUNDS = [
  '#eef3f8',
  '#f7f3f6',
  '#f3f4f6',
  '#eff6ff',
  '#f0fdf4',
  '#fff7ed',
  '#ffffff',
]
const DARK_BACKGROUNDS = ['#000000', '#0b1220', '#111827', '#172033', '#1b1b2f', '#1c1917']
const LIGHT_TEXT_COLORS = [
  '#0b1b32',
  '#1e293b',
  '#334155',
  '#1e3a8a',
  '#14532d',
  '#581c87',
  '#7f1d1d',
]
const DARK_TEXT_COLORS = ['#ffffff', '#e2e8f0', '#bfdbfe', '#a7f3d0', '#ddd6fe', '#fecdd3']

export function PreferencesPage() {
  const { t, i18n } = useTranslation()
  const { theme, setTheme, appearance, setAppearance, resetAppearance } = useTheme()
  const language = i18n.resolvedLanguage === 'en' ? 'en' : 'vi'
  const backgrounds = theme === 'light' ? LIGHT_BACKGROUNDS : DARK_BACKGROUNDS
  const automaticBackground = getAutomaticCanvasColor(appearance.sidebarColor, theme)
  const selectedBackground = theme === 'light' ? appearance.lightCanvas : appearance.darkCanvas
  const sidebarShades = getSidebarShades(appearance.sidebarColor)
  const gradientStart = appearance.sidebarGradientStart ?? sidebarShades.start
  const gradientEnd = appearance.sidebarGradientEnd ?? sidebarShades.end
  const textColors = theme === 'light' ? LIGHT_TEXT_COLORS : DARK_TEXT_COLORS
  const backgroundValue = selectedBackground ?? automaticBackground
  const textValue =
    (theme === 'light' ? appearance.lightText : appearance.darkText) ?? textColors[0]
  const setSidebarColor = (color: string) =>
    setAppearance({
      ...appearance,
      sidebarColor: color,
      sidebarGradientStart: null,
      sidebarGradientEnd: null,
      lightCanvas: null,
      darkCanvas: null,
    })
  const setBackground = (color: string) =>
    setAppearance({
      ...appearance,
      [theme === 'light' ? 'lightCanvas' : 'darkCanvas']: color,
    })
  const setTextColor = (color: string) =>
    setAppearance({
      ...appearance,
      [theme === 'light' ? 'lightText' : 'darkText']: color === textColors[0] ? null : color,
    })
  const choiceClass = (selected: boolean) =>
    `flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? 'border-primary bg-primary/10 text-primary' : 'border-app-border bg-surface text-app interactive-muted'}`

  return (
    <div className="mx-auto w-full max-w-[1360px] pb-8">
      <div className="mb-6">
        <p className="text-primary mb-1 text-[11px] font-bold tracking-[0.18em] uppercase">
          {t('preferences.personalize')}
        </p>
        <h1 className="text-app text-[25px] font-bold tracking-tight">{t('preferences.title')}</h1>
        <p className="text-app-muted mt-1 text-sm">{t('preferences.description')}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[210px_minmax(0,1fr)]">
        <nav
          aria-label={t('preferences.title')}
          className="border-app-border bg-surface flex h-fit gap-1 rounded-2xl border p-2 shadow-sm lg:flex-col"
        >
          <a
            href="#appearance"
            className="text-primary flex flex-1 items-center gap-2 rounded-xl bg-primary/10 px-3 py-3 text-sm font-semibold lg:flex-none"
          >
            <Palette size={17} aria-hidden="true" />
            {t('preferences.appearance')}
          </a>
          <a
            href="#language"
            className="text-app-muted interactive-muted flex flex-1 items-center gap-2 rounded-xl px-3 py-3 text-sm font-medium lg:flex-none"
          >
            <Languages size={17} aria-hidden="true" />
            {t('common.language')}
          </a>
        </nav>

        <div className="border-app-border bg-surface min-w-0 rounded-2xl border shadow-sm">
          <div className="border-app-border border-b px-5 py-5 sm:px-7">
            <h2 id="appearance" className="text-app text-lg font-bold">
              {t('preferences.appearance')}
            </h2>
            <p className="text-app-muted mt-1 text-[13px]">
              {t('preferences.appearanceDescription')}
            </p>
          </div>

          <div className="grid gap-4 p-4 sm:p-6 xl:grid-cols-2">
            <section className="border-app-border rounded-2xl border p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <span className="soft-primary grid size-8 place-items-center rounded-lg">
                  <Sun size={17} />
                </span>
                <div>
                  <h3 className="text-app text-sm font-bold">{t('preferences.displayMode')}</h3>
                  <p className="text-app-muted text-xs">
                    {t('preferences.displayModeDescription')}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={theme === 'light'}
                  className={choiceClass(theme === 'light')}
                  onClick={() => setTheme('light')}
                >
                  <Sun size={17} aria-hidden="true" />
                  {t('preferences.light')}
                </button>
                <button
                  type="button"
                  aria-pressed={theme === 'dark'}
                  className={choiceClass(theme === 'dark')}
                  onClick={() => setTheme('dark')}
                >
                  <Moon size={17} aria-hidden="true" />
                  {t('preferences.dark')}
                </button>
              </div>
            </section>

            <section className="border-app-border rounded-2xl border p-4 sm:p-5">
              <h3 className="text-app text-sm font-bold">{t('preferences.sidebarColor')}</h3>
              <p className="text-app-muted mt-1 text-xs">
                {t('preferences.sidebarColorDescription')}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {SIDEBAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`${t('preferences.sidebarColor')} ${color}`}
                    aria-pressed={appearance.sidebarColor.toLowerCase() === color}
                    onClick={() => setSidebarColor(color)}
                    className="grid size-8 place-items-center rounded-full border-2 border-transparent outline-offset-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary"
                    style={{
                      backgroundColor: color,
                      outline:
                        appearance.sidebarColor.toLowerCase() === color
                          ? `2px solid ${color}`
                          : undefined,
                    }}
                  >
                    {appearance.sidebarColor.toLowerCase() === color && (
                      <Check size={16} className="text-white" aria-hidden="true" />
                    )}
                  </button>
                ))}
                <label
                  className="border-app-border text-app-muted relative grid size-8 cursor-pointer place-items-center rounded-full border"
                  title={t('preferences.customColor')}
                >
                  <Palette size={16} aria-hidden="true" />
                  <span className="sr-only">{t('preferences.customColor')}</span>
                  <input
                    type="color"
                    aria-label={t('preferences.customSidebarColor')}
                    value={appearance.sidebarColor}
                    onChange={(event) => setSidebarColor(event.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
              </div>
              <label className="border-app-border text-app mt-5 flex cursor-pointer items-center justify-between gap-3 border-t pt-4 text-[13px] font-medium">
                <span>{t('preferences.sidebarGradient')}</span>
                <input
                  type="checkbox"
                  checked={appearance.sidebarGradient}
                  onChange={(event) =>
                    setAppearance({ ...appearance, sidebarGradient: event.target.checked })
                  }
                  className="accent-primary size-4"
                />
              </label>
              {appearance.sidebarGradient && (
                <div className="mt-4">
                  <div
                    className="h-3 rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${gradientStart}, ${gradientEnd})`,
                    }}
                    aria-hidden="true"
                  />
                  <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                    {(
                      [
                        ['sidebarGradientStart', gradientStart],
                        ['sidebarGradientEnd', gradientEnd],
                      ] as const
                    ).map(([key, color], index) => (
                      <div key={key} className="contents">
                        {index === 1 && (
                          <button
                            type="button"
                            aria-label={t('preferences.swapGradient')}
                            title={t('preferences.swapGradient')}
                            onClick={() =>
                              setAppearance({
                                ...appearance,
                                sidebarGradientStart: gradientEnd,
                                sidebarGradientEnd: gradientStart,
                              })
                            }
                            className="text-app-muted interactive-muted rounded-lg p-1.5 focus-visible:outline-2 focus-visible:outline-primary"
                          >
                            <ArrowLeftRight size={15} aria-hidden="true" />
                          </button>
                        )}
                        <label className="border-app-border text-app relative flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-2 py-2 text-[11px] font-semibold">
                          <span
                            className="size-4 shrink-0 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          <span className="truncate uppercase">{color}</span>
                          <input
                            type="color"
                            aria-label={t(
                              index === 0 ? 'preferences.gradientStart' : 'preferences.gradientEnd',
                            )}
                            value={color}
                            onChange={(event) =>
                              setAppearance({ ...appearance, [key]: event.target.value })
                            }
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <section className="border-app-border rounded-2xl border p-4 sm:p-5">
              <h3 className="text-app text-sm font-bold">{t('preferences.backgroundColor')}</h3>
              <p className="text-app-muted mt-1 text-xs">
                {t('preferences.backgroundColorDescription')}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  aria-label={t('preferences.followSidebar')}
                  title={t('preferences.followSidebar')}
                  aria-pressed={selectedBackground === null}
                  onClick={() =>
                    setAppearance({
                      ...appearance,
                      [theme === 'light' ? 'lightCanvas' : 'darkCanvas']: null,
                    })
                  }
                  className="border-app-border grid size-8 place-items-center rounded-full border outline-offset-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary"
                  style={{
                    backgroundColor: automaticBackground,
                    outline:
                      selectedBackground === null ? '2px solid var(--color-primary)' : undefined,
                  }}
                >
                  {selectedBackground === null && (
                    <Check
                      size={15}
                      color={theme === 'dark' ? '#ffffff' : '#0d1e4c'}
                      aria-hidden="true"
                    />
                  )}
                </button>
                {backgrounds.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`${t('preferences.backgroundColor')} ${color}`}
                    aria-pressed={selectedBackground?.toLowerCase() === color}
                    onClick={() => setBackground(color)}
                    className="border-app-border grid size-8 place-items-center rounded-full border outline-offset-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary"
                    style={{
                      backgroundColor: color,
                      outline:
                        selectedBackground?.toLowerCase() === color
                          ? '2px solid var(--color-primary)'
                          : undefined,
                    }}
                  >
                    {selectedBackground?.toLowerCase() === color && (
                      <Check
                        size={15}
                        color={theme === 'dark' ? '#ffffff' : '#0d1e4c'}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ))}
                <label
                  className="border-app-border text-app-muted relative grid size-8 cursor-pointer place-items-center rounded-full border"
                  title={t('preferences.customColor')}
                >
                  <Palette size={16} aria-hidden="true" />
                  <span className="sr-only">{t('preferences.customColor')}</span>
                  <input
                    type="color"
                    aria-label={t('preferences.customBackgroundColor')}
                    value={backgroundValue}
                    onChange={(event) => setBackground(event.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
              </div>
              <p className="text-app-muted mt-4 text-xs">
                {t('preferences.currentColor')}:{' '}
                <span className="text-app font-semibold uppercase">{backgroundValue}</span>
                {selectedBackground === null && <span> · {t('preferences.followSidebar')}</span>}
              </p>
            </section>

            <section className="border-app-border rounded-2xl border p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <span className="soft-primary grid size-8 place-items-center rounded-lg">
                  <Type size={17} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-app text-sm font-bold">{t('preferences.textColor')}</h3>
                  <p className="text-app-muted text-xs">{t('preferences.textColorDescription')}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {textColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`${t('preferences.textColor')} ${color}`}
                    aria-pressed={textValue.toLowerCase() === color}
                    onClick={() => setTextColor(color)}
                    className="border-app-border grid size-8 place-items-center rounded-full border outline-offset-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary"
                    style={{
                      backgroundColor: color,
                      outline:
                        textValue.toLowerCase() === color
                          ? '2px solid var(--color-primary)'
                          : undefined,
                    }}
                  >
                    {textValue.toLowerCase() === color && (
                      <Check
                        size={15}
                        color={theme === 'light' ? '#ffffff' : '#0b1b32'}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ))}
                <label
                  className="border-app-border text-app-muted relative grid size-8 cursor-pointer place-items-center rounded-full border"
                  title={t('preferences.customColor')}
                >
                  <Palette size={16} aria-hidden="true" />
                  <span className="sr-only">{t('preferences.customColor')}</span>
                  <input
                    type="color"
                    aria-label={t('preferences.customTextColor')}
                    value={textValue}
                    onChange={(event) => setTextColor(event.target.value)}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </label>
              </div>
              <p className="text-app-muted mt-4 text-xs">
                {t('preferences.currentColor')}:{' '}
                <span className="text-app font-semibold uppercase">{textValue}</span>
              </p>
            </section>

            <section id="language" className="border-app-border rounded-2xl border p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <span className="soft-primary grid size-8 place-items-center rounded-lg">
                  <Languages size={17} />
                </span>
                <div>
                  <h3 className="text-app text-sm font-bold">{t('common.language')}</h3>
                  <p className="text-app-muted text-xs">{t('preferences.languageDescription')}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={language === 'vi'}
                  className={choiceClass(language === 'vi')}
                  onClick={() => void i18n.changeLanguage('vi')}
                >
                  {t('preferences.vietnamese')}
                </button>
                <button
                  type="button"
                  aria-pressed={language === 'en'}
                  className={choiceClass(language === 'en')}
                  onClick={() => void i18n.changeLanguage('en')}
                >
                  {t('preferences.english')}
                </button>
              </div>
            </section>

            <section className="border-app-border rounded-2xl border p-4 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <span className="soft-primary grid size-8 place-items-center rounded-lg">
                  <LayoutDashboard size={17} />
                </span>
                <div>
                  <h3 className="text-app text-sm font-bold">{t('preferences.preview')}</h3>
                  <p className="text-app-muted text-xs">{t('preferences.previewDescription')}</p>
                </div>
              </div>
              <div className="border-app-border bg-canvas flex h-36 overflow-hidden rounded-xl border shadow-inner">
                <div className="sidebar-surface flex w-28 shrink-0 flex-col gap-2 border-r p-2.5">
                  <div className="mb-1 grid size-6 place-items-center rounded-md bg-white/15">
                    <LayoutDashboard size={14} aria-hidden="true" />
                  </div>
                  <div className="text-[10px] font-semibold text-white">
                    {t('preferences.previewNavigation')}
                  </div>
                  <div className="text-[9px] text-white/80">{t('preferences.previewItem')}</div>
                  <div
                    className="rounded-md bg-white px-1.5 py-1 text-[9px] font-semibold"
                    style={{ color: 'var(--sidebar-deep)' }}
                  >
                    {t('common.settings')}
                  </div>
                </div>
                <div className="min-w-0 flex-1 p-3">
                  <div className="bg-surface text-app mb-3 rounded-md px-2 py-1 text-[10px] font-semibold">
                    {t('preferences.previewHeading')}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((item) => (
                      <div
                        key={item}
                        className="bg-surface flex h-12 items-center justify-center rounded-md"
                      >
                        <span className="text-app text-xs font-bold">{item}</span>
                      </div>
                    ))}
                  </div>
                  <div className="bg-surface text-app-muted mt-2 rounded-md px-2 py-1 text-[9px]">
                    {t('preferences.previewCaption')}
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="border-app-border flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 sm:px-6">
            <p className="text-app-muted text-xs">{t('preferences.savedAutomatically')}</p>
            <button
              type="button"
              onClick={resetAppearance}
              className="border-app-border text-app interactive-muted inline-flex items-center gap-2 rounded-xl border bg-surface px-4 py-2.5 text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <RotateCcw size={15} aria-hidden="true" />
              {t('preferences.resetDefault')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
