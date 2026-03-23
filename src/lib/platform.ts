declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
    };
  }
}

export const isNativeApp = (): boolean => {
  if (window.Capacitor?.isNativePlatform?.()) return true;
  const mode = import.meta.env.VITE_APP_MODE;
  return mode === 'customer' || mode === 'driver' || mode === 'business';
};
