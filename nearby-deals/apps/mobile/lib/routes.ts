/**
 * Typed route helpers for Expo Router deep links and navigation.
 * Complements `experiments.typedRoutes` in app.json.
 */
export const routes = {
  auth: {
    login: "/(auth)/login",
    register: "/(auth)/register",
  },
  consumer: {
    discover: "/(consumer)/(tabs)",
    map: "/(consumer)/(tabs)/map",
    favorites: "/(consumer)/(tabs)/favorites",
    profile: "/(consumer)/(tabs)/profile",
    offer: (id: string) => `/(consumer)/offer/${id}` as const,
    business: (id: string) => `/(consumer)/business/${id}` as const,
    claim: (offerId: string) => `/(consumer)/claim/${offerId}` as const,
  },
  business: {
    dashboard: "/(business)/(tabs)",
    offers: "/(business)/(tabs)/offers",
    newOffer: "/(business)/(tabs)/offers/new",
    editOffer: (id: string) => `/(business)/(tabs)/offers/${id}/edit` as const,
    businessProfile: "/(business)/(tabs)/business",
    location: "/(business)/(tabs)/business/location",
    setup: "/(business)/onboarding/setup",
  },
} as const;
