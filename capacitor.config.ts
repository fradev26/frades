import type { CapacitorConfig } from '@capacitor/cli';

// Default config - used by `npx cap init`
// For app-specific builds, use capacitor.customer.config.ts or capacitor.driver.config.ts
const config: CapacitorConfig = {
  appId: 'app.lovable.fde98a15c5f7470bb9fcf9f330ebbdb6',
  appName: 'Frades Chauffeurs Service',
  webDir: 'dist',
  server: {
    url: 'https://fde98a15-c5f7-470b-b9fc-f9f330ebbdb6.lovableproject.com?forceHideBadge=true',
    cleartext: true,
  },
};

export default config;
