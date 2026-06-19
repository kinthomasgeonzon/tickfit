/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public base URL of the BFF API in deployed builds (empty in dev → Vite proxy). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
