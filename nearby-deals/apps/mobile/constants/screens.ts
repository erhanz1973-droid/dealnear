import type { UserRole } from "../../../types/database";

/** Maps profile.role → default post-login route */
export function defaultRouteForRole(role: UserRole): string {
  switch (role) {
    case "business_owner":
      return "/(business)/(tabs)";
    case "both":
      return "/(consumer)/(tabs)";
    case "consumer":
    default:
      return "/(consumer)/(tabs)";
  }
}

export const TAB_BAR = {
  consumer: {
    discover: { title: "Keşfet", icon: "search" as const },
    map: { title: "Harita", icon: "map" as const },
    favorites: { title: "Favoriler", icon: "heart" as const },
    profile: { title: "Profil", icon: "user" as const },
  },
  business: {
    dashboard: { title: "Panel", icon: "grid" as const },
    offers: { title: "Teklifler", icon: "tag" as const },
    business: { title: "İşletme", icon: "store" as const },
    account: { title: "Hesap", icon: "settings" as const },
  },
} as const;
