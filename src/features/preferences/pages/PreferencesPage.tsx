import { Languages, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../../../app/store/theme.store'

export function PreferencesPage() {
  const { t, i18n } = useTranslation()
  const { theme, setTheme } = useTheme()
  const language = i18n.resolvedLanguage === 'en' ? 'en' : 'vi'

  const optionClass = (selected: boolean) =>
    `border-app-border flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
      selected
        ? 'border-primary bg-primary/10 text-primary'
        : 'bg-surface text-app interactive-muted'
    }`

  return (
    <div className="app-scrollbar h-full overflow-y-auto text-[13px]">
      <h1 className="text-app mb-4 text-[22px] font-semibold">{t('common.settings')}</h1>

      <div className="grid max-w-3xl gap-3 md:grid-cols-2">
        <section className="border-app-border bg-surface rounded-xl border p-4">
          <h2 className="text-app mb-4 text-[14px] font-semibold">{t('common.theme')}</h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={theme === 'light'}
              className={optionClass(theme === 'light')}
              onClick={() => setTheme('light')}
            >
              <Sun size={17} aria-hidden="true" />
              {t('preferences.light')}
            </button>
            <button
              type="button"
              aria-pressed={theme === 'dark'}
              className={optionClass(theme === 'dark')}
              onClick={() => setTheme('dark')}
            >
              <Moon size={17} aria-hidden="true" />
              {t('preferences.dark')}
            </button>
          </div>
        </section>

        <section className="border-app-border bg-surface rounded-xl border p-4">
          <h2 className="text-app mb-4 flex items-center gap-2 text-[14px] font-semibold">
            <Languages size={17} aria-hidden="true" />
            {t('common.language')}
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={language === 'vi'}
              className={optionClass(language === 'vi')}
              onClick={() => void i18n.changeLanguage('vi')}
            >
              {t('preferences.vietnamese')}
            </button>
            <button
              type="button"
              aria-pressed={language === 'en'}
              className={optionClass(language === 'en')}
              onClick={() => void i18n.changeLanguage('en')}
            >
              {t('preferences.english')}
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
