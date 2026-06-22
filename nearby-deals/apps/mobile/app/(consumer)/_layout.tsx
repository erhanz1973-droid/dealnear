import { Redirect, Stack } from "expo-router";
import { RequireAuth } from "@/components/auth/AuthGuards";
import { useAuth } from "@/contexts/AuthContext";

export default function ConsumerLayout() {
  const { profile } = useAuth();

  return (
    <RequireAuth>
      {profile?.role === "business_owner" ? (
        <Redirect href="/(business)/(tabs)" />
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="offer/[id]"
            options={{ headerShown: true, title: "Teklif", presentation: "card" }}
          />
          <Stack.Screen
            name="business/[id]"
            options={{ headerShown: true, title: "İşletme", presentation: "card" }}
          />
          <Stack.Screen
            name="claim/[offerId]"
            options={{
              headerShown: true,
              title: "Teklifi Kullan",
              presentation: "modal",
            }}
          />
        </Stack>
      )}
    </RequireAuth>
  );
}
