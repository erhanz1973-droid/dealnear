import { Stack } from "expo-router";

/** Nested stack for offer list → create → edit */
export default function OffersStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "Tekliflerim", headerShown: true }} />
      <Stack.Screen name="new" options={{ title: "Yeni Teklif", presentation: "modal" }} />
      <Stack.Screen name="[id]/index" options={{ title: "Teklif Detayı" }} />
      <Stack.Screen name="[id]/edit" options={{ title: "Teklifi Düzenle", presentation: "modal" }} />
    </Stack>
  );
}
