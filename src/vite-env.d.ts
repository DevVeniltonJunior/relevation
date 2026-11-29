/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BABY_GENDER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
