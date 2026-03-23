export type AppMode = 'customer' | 'driver' | 'business' | 'full';

export const getAppMode = (): AppMode => {
  const mode = import.meta.env.VITE_APP_MODE;
  if (mode === 'customer') return 'customer';
  if (mode === 'driver') return 'driver';
  if (mode === 'business') return 'business';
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

export const isBusinessApp = () => {
  const mode = getAppMode();
  return mode === 'business' || mode === 'full';
};

export const isFullApp = () => getAppMode() === 'full';
