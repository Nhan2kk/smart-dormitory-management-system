import { Check, Layers } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/store/theme.store'
import { WALLPAPER_NAMES, wallpaperUrl } from '../../../common/constants/wallpapers'
import type { TransparencyLevel } from '../../../common/types'
import { OptionButton, SettingGroup, SettingGroups, SettingsCard, SwitchRow } from './SettingsUi'

const LEVELS: TransparencyLevel[] = ['soft', 'medium', 'clear']

/**
 * Thẻ chế độ trong suốt (giống mobile): công tắc bật kính, chọn ảnh nền và độ trong. Phần chọn ảnh
 * và độ trong chỉ hiện khi đã bật.
 */
export function TransparencyCard() {
  const { t } = useTranslation()
  const { appearance, setAppearance } = useTheme()

  return (
    <SettingsCard
      icon={Layers}
      title={t('preferences.transparent')}
      description={t('preferences.transparentDescription')}
    >
      <div className="border-app-border rounded-xl border px-1 py-0.5">
        <SwitchRow
          icon={Layers}
          label={t('preferences.transparentOn')}
          description={t('preferences.transparentOnSub')}
          checked={appearance.transparentMode}
          onChange={(checked) => setAppearance({ ...appearance, transparentMode: checked })}
        />
      </div>

      {appearance.transparentMode && (
        <div className="motion-rise mt-4">
          <SettingGroups columns="lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <SettingGroup label={t('preferences.wallpaper')}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {WALLPAPER_NAMES.map((name) => {
                  const selected = appearance.wallpaper === name
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={selected}
                      aria-label={t(`preferences.wallpapers.${name}`)}
                      onClick={() => setAppearance({ ...appearance, wallpaper: name })}
                      className={`group relative h-20 overflow-hidden rounded-xl border-2 bg-cover bg-center transition-[border-color,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? 'border-primary' : 'border-transparent'}`}
                      style={{ backgroundImage: `url("${wallpaperUrl(name, 320)}")` }}
                    >
                      <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                      {selected && (
                        <span className="bg-primary text-on-primary absolute top-1.5 right-1.5 grid size-5 place-items-center rounded-full">
                          <Check size={13} aria-hidden="true" />
                        </span>
                      )}
                      <span className="absolute bottom-1.5 left-2 text-[12px] font-semibold text-white">
                        {t(`preferences.wallpapers.${name}`)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </SettingGroup>
            <SettingGroup label={t('preferences.transparencyLevel')}>
              <div className="grid grid-cols-3 gap-2">
                {LEVELS.map((level) => (
                  <OptionButton
                    key={level}
                    selected={appearance.transparencyLevel === level}
                    onClick={() => setAppearance({ ...appearance, transparencyLevel: level })}
                  >
                    {t(`preferences.transparencyLevels.${level}`)}
                  </OptionButton>
                ))}
              </div>
            </SettingGroup>
          </SettingGroups>
        </div>
      )}
    </SettingsCard>
  )
}
