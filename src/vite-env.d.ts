/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_MODE?: 'customer' | 'driver';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
