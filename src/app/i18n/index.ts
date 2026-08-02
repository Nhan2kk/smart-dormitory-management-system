import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { en } from './locales/en'
import { vi } from './locales/vi'
import type { SupportedLanguage } from '../../common/types'

export const supportedLanguages = ['vi', 'en'] as const
const savedLanguage = localStorage.getItem('smart-dorm.language')
const initialLanguage: SupportedLanguage = savedLanguage === 'en' ? 'en' : 'vi'

void i18n.use(initReactI18next).init({
  resources: { vi: { translation: vi }, en: { translation: en } },
  lng: initialLanguage,
  fallbackLng: 'vi',
  interpolation: { escapeValue: false },
  returnObjects: true,
})
i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language
  localStorage.setItem('smart-dorm.language', language)
})

export default i18n
