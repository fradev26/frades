import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.frades.driver',
  appName: 'Frades Chauffeurs Service Chauffeur',
  webDir: 'dist',
  // IMPORTANT: Remove the 'server' block below for production App Store builds.
  // It is only used during development for hot-reload.
  server: {
    url: 'https://fde98a15-c5f7-470b-b9fc-f9f330ebbdb6.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
  plugins: {
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#FFFFFF',
    },
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#FFFFFF',
      showSpinner: false,
    },
  },
};

export default config;
