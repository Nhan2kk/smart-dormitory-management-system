import { Languages, LayoutDashboard, Moon, RotateCcw, Sun, Type } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/store/theme.store'
import { Button, ConfirmDialog } from '../../../common/components'
import type { FontFamilyOption, FontSizeOption } from '../../../common/types'
import { AppearancePreview } from '../components/AppearancePreview'
import { ColorsCard } from '../components/ColorsCard'
import { OptionButton, SettingGroup, SettingGroups, SettingsCard } from '../components/SettingsUi'
import { SidebarConfigCard } from '../components/SidebarConfigCard'
import { TransparencyCard } from '../components/TransparencyCard'

const FONT_FAMILIES: { value: FontFamilyOption; label: string; family: string }[] = [
  { value: 'inter', label: 'Inter', family: 'Inter, sans-serif' },
  { value: 'be-vietnam', label: 'Be Vietnam Pro', family: "'Be Vietnam Pro', sans-serif" },
  { value: 'roboto', label: 'Roboto', family: 'Roboto, sans-serif' },
]
const FONT_SIZES: FontSizeOption[] = ['small', 'medium', 'large']
/**
 * Trang Cài đặt giao diện: cột trái là các nhóm tùy chọn (chung, sidebar, trong suốt, màu sắc, chữ),
 * cột phải là bản xem trước trực tiếp luôn nằm trong tầm nhìn. Mọi thay đổi áp dụng và lưu ngay.
 */
export function PreferencesPage() {
  const { t, i18n } = useTranslation()
  const { theme, setTheme, appearance, setAppearance, resetAppearance } = useTheme()
  const [confirmReset, setConfirmReset] = useState(false)
  const language = i18n.resolvedLanguage === 'en' ? 'en' : 'vi'

  return (
    <div className="app-scrollbar flex h-full min-h-0 w-full flex-col overflow-y-auto">
      <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-3 py-2">
        <div className="min-w-0">
          <h1 className="text-app text-[22px] font-semibold">{t('preferences.title')}</h1>
          <p className="text-app-muted text-[13px]">{t('preferences.description')}</p>
        </div>
        <Button
          variant="secondary"
          onClick={() => setConfirmReset(true)}
          className="flex items-center gap-2"
        >
          <RotateCcw size={15} aria-hidden="true" />
          {t('preferences.resetDefault')}
        </Button>
      </header>

      <div className="grid gap-4 pt-2 pb-4 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
        <div className="motion-stagger flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <SettingsCard
              icon={Sun}
              title={t('preferences.displayMode')}
              description={t('preferences.displayModeDescription')}
            >
              <div className="grid grid-cols-2 gap-2">
                <OptionButton selected={theme === 'light'} onClick={() => setTheme('light')}>
                  <Sun size={17} aria-hidden="true" />
                  {t('preferences.light')}
                </OptionButton>
                <OptionButton selected={theme === 'dark'} onClick={() => setTheme('dark')}>
                  <Moon size={17} aria-hidden="true" />
                  {t('preferences.dark')}
                </OptionButton>
              </div>
            </SettingsCard>

            <SettingsCard
              icon={Languages}
              title={t('common.language')}
              description={t('preferences.languageDescription')}
            >
              <div id="language" className="grid grid-cols-2 gap-2">
                <OptionButton
                  selected={language === 'vi'}
                  onClick={() => void i18n.changeLanguage('vi')}
                >
                  {t('preferences.vietnamese')}
                </OptionButton>
                <OptionButton
                  selected={language === 'en'}
                  onClick={() => void i18n.changeLanguage('en')}
                >
                  {t('preferences.english')}
                </OptionButton>
              </div>
            </SettingsCard>
          </div>

          <SidebarConfigCard />

          <TransparencyCard />

          <ColorsCard />

          <SettingsCard
            icon={Type}
            title={t('preferences.typography')}
            description={t('preferences.typographyDescription')}
          >
            <SettingGroups columns="lg:grid-cols-2">
              <SettingGroup label={t('preferences.typography')}>
                <div className="grid grid-cols-3 gap-2">
                  {FONT_FAMILIES.map(({ value, label, family }) => (
                    <OptionButton
                      key={value}
                      selected={appearance.fontFamily === value}
                      style={{ fontFamily: family }}
                      onClick={() => setAppearance({ ...appearance, fontFamily: value })}
                    >
                      {label}
                    </OptionButton>
                  ))}
                </div>
              </SettingGroup>
              <SettingGroup label={t('preferences.fontSize')}>
                <div className="grid grid-cols-3 gap-2">
                  {FONT_SIZES.map((size, index) => (
                    <OptionButton
                      key={size}
                      selected={appearance.fontSize === size}
                      onClick={() => setAppearance({ ...appearance, fontSize: size })}
                    >
                      <span
                        aria-hidden="true"
                        className="font-bold"
                        style={{ fontSize: 12 + index * 3 }}
                      >
                        A
                      </span>
                      {t(`preferences.fontSizes.${size}`)}
                    </OptionButton>
                  ))}
                </div>
              </SettingGroup>
            </SettingGroups>
          </SettingsCard>
        </div>

        {/* Xem trước luôn trong tầm nhìn khi cuộn các tùy chọn (màn rộng). */}
        <aside className="flex flex-col gap-3 xl:sticky xl:top-2">
          <SettingsCard
            icon={LayoutDashboard}
            title={t('preferences.preview')}
            description={t('preferences.previewDescription')}
          >
            <AppearancePreview />
          </SettingsCard>
          <p className="text-app-muted px-1 text-xs">{t('preferences.savedAutomatically')}</p>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmReset}
        tone="warning"
        title={t('preferences.resetDefault')}
        message={t('preferences.resetConfirm')}
        confirmLabel={t('preferences.resetDefault')}
        cancelLabel={t('common.cancel')}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetAppearance()
          setConfirmReset(false)
        }}
      />
    </div>
  )
}
