/// <reference types="expo/types" />

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface ExpoProcessEnv {
  EXPO_PUBLIC_SUPABASE_URL?: string;
  EXPO_PUBLIC_SUPABASE_ANON_KEY?: string;
}

declare namespace NodeJS {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface ProcessEnv extends ExpoProcessEnv {}
}
