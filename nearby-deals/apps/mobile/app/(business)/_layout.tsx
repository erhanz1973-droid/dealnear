import { Redirect, Stack } from "expo-router";
import { RequireAuth } from "@/components/auth/AuthGuards";
import { useAuth } from "@/contexts/AuthContext";

export default function BusinessLayout() {
  const { profile } = useAuth();

  return (
    <RequireAuth>
      {profile?.role === "consumer" ? (
        <Redirect href="/(consumer)/(tabs)" />
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="onboarding/setup"
            options={{ title: "İşletme Kurulumu", presentation: "modal" }}
          />
        </Stack>
      )}
    </RequireAuth>
  );
}
