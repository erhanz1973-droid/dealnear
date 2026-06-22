import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Profile, UserRole } from "@/types/database";
import {
  STORAGE_KEYS,
  type PreferredMode,
} from "@/constants/storage";

export function resolveHomeHref(
  role: UserRole,
  preferredMode: PreferredMode | null,
): "/(consumer)/(tabs)" | "/(business)/(tabs)" {
  if (role === "consumer") return "/(consumer)/(tabs)";
  if (role === "business_owner") return "/(business)/(tabs)";
  return preferredMode === "business"
    ? "/(business)/(tabs)"
    : "/(consumer)/(tabs)";
}

export async function loadPreferredMode(): Promise<PreferredMode | null> {
  const value = await AsyncStorage.getItem(STORAGE_KEYS.preferredMode);
  if (value === "consumer" || value === "business") return value;
  return null;
}

export async function savePreferredMode(mode: PreferredMode): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.preferredMode, mode);
}

export function postSignUpHref(
  role: Profile["role"],
): "/(consumer)/(tabs)" | "/(business)/onboarding/setup" {
  if (role === "business_owner") {
    return "/(business)/onboarding/setup";
  }
  return "/(consumer)/(tabs)";
}
