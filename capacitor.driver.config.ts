import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.frades.driver',
  appName: 'FRADES Chauffeur',
  webDir: 'dist',
  server: {
    url: 'https://fde98a15-c5f7-470b-b9fc-f9f330ebbdb6.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
};

export default config;
