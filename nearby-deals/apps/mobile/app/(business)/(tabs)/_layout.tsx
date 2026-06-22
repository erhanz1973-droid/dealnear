import { Tabs } from "expo-router";

/**
 * Business tab bar — merchant portal.
 */
export default function BusinessTabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{ title: "Panel", tabBarLabel: "Panel", headerShown: true }}
      />
      <Tabs.Screen
        name="offers"
        options={{ title: "Teklifler", tabBarLabel: "Teklifler" }}
      />
      <Tabs.Screen
        name="business"
        options={{ title: "İşletme", tabBarLabel: "İşletme" }}
      />
      <Tabs.Screen
        name="account"
        options={{ title: "Hesap", tabBarLabel: "Hesap", headerShown: true }}
      />
    </Tabs>
  );
}
