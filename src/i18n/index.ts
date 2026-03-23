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
import nlHome from './locales/nl/home.json';
import nlDriver from './locales/nl/driver.json';
import nlSeo from './locales/nl/seo.json';
import nlLanding from './locales/nl/landing.json';
import nlBusiness from './locales/nl/business.json';

import enCommon from './locales/en/common.json';
import enNavigation from './locales/en/navigation.json';
import enBooking from './locales/en/booking.json';
import enAuth from './locales/en/auth.json';
import enServices from './locales/en/services.json';
import enPortal from './locales/en/portal.json';
import enHome from './locales/en/home.json';
import enDriver from './locales/en/driver.json';
import enSeo from './locales/en/seo.json';
import enLanding from './locales/en/landing.json';
import enBusiness from './locales/en/business.json';

import frCommon from './locales/fr/common.json';
import frNavigation from './locales/fr/navigation.json';
import frBooking from './locales/fr/booking.json';
import frAuth from './locales/fr/auth.json';
import frServices from './locales/fr/services.json';
import frPortal from './locales/fr/portal.json';
import frHome from './locales/fr/home.json';
import frDriver from './locales/fr/driver.json';
import frSeo from './locales/fr/seo.json';
import frLanding from './locales/fr/landing.json';
import frBusiness from './locales/fr/business.json';

import deCommon from './locales/de/common.json';
import deNavigation from './locales/de/navigation.json';
import deBooking from './locales/de/booking.json';
import deAuth from './locales/de/auth.json';
import deServices from './locales/de/services.json';
import dePortal from './locales/de/portal.json';
import deHome from './locales/de/home.json';
import deDriver from './locales/de/driver.json';
import deSeo from './locales/de/seo.json';
import deLanding from './locales/de/landing.json';
import deBusiness from './locales/de/business.json';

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
    home: nlHome,
    driver: nlDriver,
    seo: nlSeo,
    business: nlBusiness,
    landing: nlLanding,
  },
  en: {
    common: enCommon,
    navigation: enNavigation,
    booking: enBooking,
    auth: enAuth,
    services: enServices,
    portal: enPortal,
    home: enHome,
    driver: enDriver,
    seo: enSeo,
    business: enBusiness,
    landing: enLanding,
  },
  fr: {
    common: frCommon,
    navigation: frNavigation,
    booking: frBooking,
    auth: frAuth,
    services: frServices,
    portal: frPortal,
    home: frHome,
    driver: frDriver,
    seo: frSeo,
    business: frBusiness,
    landing: frLanding,
  },
  de: {
    common: deCommon,
    navigation: deNavigation,
    booking: deBooking,
    auth: deAuth,
    services: deServices,
    portal: dePortal,
    home: deHome,
    driver: deDriver,
    seo: deSeo,
    business: deBusiness,
    landing: deLanding,
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en', // Default language
    fallbackLng: 'en',
    supportedLngs: ['nl', 'en', 'fr', 'de'],
    ns: ['common', 'navigation', 'booking', 'auth', 'services', 'portal', 'home', 'driver', 'seo', 'business', 'landing'],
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
