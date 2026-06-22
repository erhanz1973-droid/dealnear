import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";

export default function RoleSwitchScreen() {
  const { setPreferredMode, hasRole } = useAuth();

  async function goConsumer() {
    await setPreferredMode("consumer");
    router.replace("/(consumer)/(tabs)");
  }

  async function goBusiness() {
    await setPreferredMode("business");
    router.replace("/(business)/(tabs)");
  }

  if (!hasRole("both")) {
    router.replace("/");
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mod Seç</Text>
      <Button title="Müşteri — fırsatları keşfet" onPress={goConsumer} />
      <Button
        title="İşletme — teklif yönet"
        variant="secondary"
        onPress={goBusiness}
        style={styles.second}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "center" },
  title: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 24,
    textAlign: "center",
  },
  second: { marginTop: 12 },
});
