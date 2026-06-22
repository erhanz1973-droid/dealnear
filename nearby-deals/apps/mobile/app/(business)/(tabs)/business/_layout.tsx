import { Stack } from "expo-router";

/** Business profile + map location picker */
export default function BusinessProfileStackLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "İşletme Profili", headerShown: true }} />
      <Stack.Screen name="location" options={{ title: "Konum Seç", presentation: "modal" }} />
      <Stack.Screen name="edit" options={{ title: "Profili Düzenle", presentation: "modal" }} />
    </Stack>
  );
}
