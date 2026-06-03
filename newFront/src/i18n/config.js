import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import es from './locales/es';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      es: { ...es }
    },
    lng: 'es', // idioma por defecto
    fallbackLng: 'es',
    interpolation: {
      escapeValue: false // react ya protege contra xss
    },
    ns: ['common', 'auth', 'layout', 'dashboard', 'imageEdit', 'videoEdit', 'settings', 'projects', 'tools', 'billing', 'library', 'landing'],
    defaultNS: 'common'
  });

export default i18n;
