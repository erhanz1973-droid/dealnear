import { Tabs } from "expo-router";

/**
 * Consumer tab bar — primary discovery UX.
 */
export default function ConsumerTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: true }}>
      <Tabs.Screen
        name="index"
        options={{ title: "Keşfet", tabBarLabel: "Keşfet" }}
      />
      <Tabs.Screen
        name="map"
        options={{ title: "Harita", tabBarLabel: "Harita" }}
      />
      <Tabs.Screen
        name="favorites"
        options={{ title: "Favoriler", tabBarLabel: "Favoriler" }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profil", tabBarLabel: "Profil" }}
      />
    </Tabs>
  );
}
