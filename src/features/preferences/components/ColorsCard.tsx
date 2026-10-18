import { ArrowLeftRight, Check, Palette } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/store/theme.store'
import { getAutomaticCanvasColor, getSidebarShades } from '../../../app/store/appearance.utils'
import { SettingGroup, SettingGroups, SettingsCard } from './SettingsUi'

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

const SWATCH =
  'grid size-8 place-items-center rounded-full outline-offset-2 transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-primary'

/** Ô chọn màu bất kỳ (input type=color ẩn phủ lên biểu tượng bảng màu). */
function CustomColor({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (color: string) => void
}) {
  const { t } = useTranslation()
  return (
    <label
      className="border-app-border text-app-muted relative grid size-8 cursor-pointer place-items-center rounded-full border border-dashed"
      title={t('preferences.customColor')}
    >
      <Palette size={16} aria-hidden="true" />
      <span className="sr-only">{t('preferences.customColor')}</span>
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </label>
  )
}

/** Thẻ màu sắc: màu sidebar (kèm gradient), màu nền và màu chữ, chia ba nhóm cạnh nhau. */
export function ColorsCard() {
  const { t } = useTranslation()
  const { theme, appearance, setAppearance } = useTheme()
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
  const checkOnLight = theme === 'dark' ? '#ffffff' : '#0d1e4c'

  const setSidebarColor = (color: string) =>
    setAppearance({
      ...appearance,
      sidebarColor: color,
      sidebarGradientStart: null,
      sidebarGradientEnd: null,
      lightCanvas: null,
      darkCanvas: null,
    })
  const setBackground = (color: string | null) =>
    setAppearance({ ...appearance, [theme === 'light' ? 'lightCanvas' : 'darkCanvas']: color })
  const setTextColor = (color: string) =>
    setAppearance({
      ...appearance,
      [theme === 'light' ? 'lightText' : 'darkText']: color === textColors[0] ? null : color,
    })
  const ring = (selected: boolean, color = 'var(--color-primary)') =>
    selected ? `2px solid ${color}` : undefined

  return (
    <SettingsCard
      icon={Palette}
      title={t('preferences.colors')}
      description={t('preferences.colorsDescription')}
    >
      <SettingGroups columns="lg:grid-cols-3">
        <SettingGroup label={t('preferences.sidebarColor')}>
          <div className="flex flex-wrap items-center gap-2.5">
            {SIDEBAR_COLORS.map((color) => {
              const selected = appearance.sidebarColor.toLowerCase() === color
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={`${t('preferences.sidebarColor')} ${color}`}
                  aria-pressed={selected}
                  onClick={() => setSidebarColor(color)}
                  className={SWATCH}
                  style={{ backgroundColor: color, outline: ring(selected, color) }}
                >
                  {selected && <Check size={16} className="text-white" aria-hidden="true" />}
                </button>
              )
            })}
            <CustomColor
              label={t('preferences.customSidebarColor')}
              value={appearance.sidebarColor}
              onChange={setSidebarColor}
            />
          </div>
          <label className="text-app mt-4 flex cursor-pointer items-center justify-between gap-3 text-[13px] font-medium">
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
            <div className="motion-rise mt-3">
              <div
                className="h-3 rounded-full"
                style={{ background: `linear-gradient(90deg, ${gradientStart}, ${gradientEnd})` }}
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
        </SettingGroup>

        <SettingGroup label={t('preferences.backgroundColor')}>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              aria-label={t('preferences.followSidebar')}
              title={t('preferences.followSidebar')}
              aria-pressed={selectedBackground === null}
              onClick={() => setBackground(null)}
              className={`border-app-border border ${SWATCH}`}
              style={{
                backgroundColor: automaticBackground,
                outline: ring(selectedBackground === null),
              }}
            >
              {selectedBackground === null && (
                <Check size={15} color={checkOnLight} aria-hidden="true" />
              )}
            </button>
            {backgrounds.map((color) => {
              const selected = selectedBackground?.toLowerCase() === color
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={`${t('preferences.backgroundColor')} ${color}`}
                  aria-pressed={selected}
                  onClick={() => setBackground(color)}
                  className={`border-app-border border ${SWATCH}`}
                  style={{ backgroundColor: color, outline: ring(selected) }}
                >
                  {selected && <Check size={15} color={checkOnLight} aria-hidden="true" />}
                </button>
              )
            })}
            <CustomColor
              label={t('preferences.customBackgroundColor')}
              value={backgroundValue}
              onChange={setBackground}
            />
          </div>
          <p className="text-app-muted mt-4 text-xs">
            {t('preferences.currentColor')}:{' '}
            <span className="text-app font-semibold uppercase">{backgroundValue}</span>
            {selectedBackground === null && <span> · {t('preferences.followSidebar')}</span>}
          </p>
        </SettingGroup>

        <SettingGroup label={t('preferences.textColor')}>
          <div className="flex flex-wrap items-center gap-2.5">
            {textColors.map((color) => {
              const selected = textValue.toLowerCase() === color
              return (
                <button
                  key={color}
                  type="button"
                  aria-label={`${t('preferences.textColor')} ${color}`}
                  aria-pressed={selected}
                  onClick={() => setTextColor(color)}
                  className={`border-app-border border ${SWATCH}`}
                  style={{ backgroundColor: color, outline: ring(selected) }}
                >
                  {selected && (
                    <Check
                      size={15}
                      color={theme === 'light' ? '#ffffff' : '#0b1b32'}
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            })}
            <CustomColor
              label={t('preferences.customTextColor')}
              value={textValue}
              onChange={setTextColor}
            />
          </div>
          <p className="text-app-muted mt-4 text-xs">
            {t('preferences.currentColor')}:{' '}
            <span className="text-app font-semibold uppercase">{textValue}</span>
          </p>
        </SettingGroup>
      </SettingGroups>
    </SettingsCard>
  )
}
