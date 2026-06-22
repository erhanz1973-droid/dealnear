/** AsyncStorage keys (non-sensitive prefs) */
export const STORAGE_KEYS = {
  preferredMode: "nearby_deals_preferred_mode",
} as const;

export type PreferredMode = "consumer" | "business";
