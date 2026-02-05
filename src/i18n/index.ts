import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Import all translation files
import nlCommon from './locales/nl/common.json';
import nlNavigation from './locales/nl/navigation.json';
import nlBooking from './locales/nl/booking.json';
import nlAuth from './locales/nl/auth.json';
import nlServices from './locales/nl/services.json';
import nlPortal from './locales/nl/portal.json';

import enCommon from './locales/en/common.json';
import enNavigation from './locales/en/navigation.json';
import enBooking from './locales/en/booking.json';
import enAuth from './locales/en/auth.json';
import enServices from './locales/en/services.json';
import enPortal from './locales/en/portal.json';

import frCommon from './locales/fr/common.json';
import frNavigation from './locales/fr/navigation.json';
import frBooking from './locales/fr/booking.json';
import frAuth from './locales/fr/auth.json';
import frServices from './locales/fr/services.json';
import frPortal from './locales/fr/portal.json';

import deCommon from './locales/de/common.json';
import deNavigation from './locales/de/navigation.json';
import deBooking from './locales/de/booking.json';
import deAuth from './locales/de/auth.json';
import deServices from './locales/de/services.json';
import dePortal from './locales/de/portal.json';

export const supportedLanguages = [
  { code: 'nl', label: 'NL', name: 'Nederlands', flag: '🇳🇱' },
  { code: 'en', label: 'EN', name: 'English', flag: '🇬🇧' },
  { code: 'fr', label: 'FR', name: 'Français', flag: '🇫🇷' },
  { code: 'de', label: 'DE', name: 'Deutsch', flag: '🇩🇪' },
] as const;

export type SupportedLanguage = typeof supportedLanguages[number]['code'];

const resources = {
  nl: {
    common: nlCommon,
    navigation: nlNavigation,
    booking: nlBooking,
    auth: nlAuth,
    services: nlServices,
    portal: nlPortal,
  },
  en: {
    common: enCommon,
    navigation: enNavigation,
    booking: enBooking,
    auth: enAuth,
    services: enServices,
    portal: enPortal,
  },
  fr: {
    common: frCommon,
    navigation: frNavigation,
    booking: frBooking,
    auth: frAuth,
    services: frServices,
    portal: frPortal,
  },
  de: {
    common: deCommon,
    navigation: deNavigation,
    booking: deBooking,
    auth: deAuth,
    services: deServices,
    portal: dePortal,
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: 'nl', // Default language
    fallbackLng: 'nl',
    supportedLngs: ['nl', 'en', 'fr', 'de'],
    ns: ['common', 'navigation', 'booking', 'auth', 'services', 'portal'],
    defaultNS: 'common',
    interpolation: {
      escapeValue: false, // React already escapes
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'i18n-lng',
    },
  });

export default i18n;
