import { Stack } from "expo-router";
import { GuestOnly } from "@/components/auth/AuthGuards";

export default function AuthLayout() {
  return (
    <GuestOnly>
      <Stack
        screenOptions={{
          headerShown: true,
          headerBackTitle: "Geri",
        }}
      >
        <Stack.Screen name="login" options={{ title: "Giriş Yap" }} />
        <Stack.Screen name="register" options={{ title: "Kayıt Ol" }} />
      </Stack>
    </GuestOnly>
  );
}
