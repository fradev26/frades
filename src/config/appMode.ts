export type AppMode = 'customer' | 'driver' | 'full';

export const getAppMode = (): AppMode => {
  const mode = import.meta.env.VITE_APP_MODE;
  if (mode === 'customer') return 'customer';
  if (mode === 'driver') return 'driver';
  return 'full'; // Default: all routes (web version)
};

export const isCustomerApp = () => {
  const mode = getAppMode();
  return mode === 'customer' || mode === 'full';
};

export const isDriverApp = () => {
  const mode = getAppMode();
  return mode === 'driver' || mode === 'full';
};

export const isFullApp = () => getAppMode() === 'full';
