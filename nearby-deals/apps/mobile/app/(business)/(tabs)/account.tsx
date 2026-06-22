import { View, Text, StyleSheet, Alert } from "react-native";
import { Link, router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";

export default function BusinessAccountScreen() {
  const { profile, signOut, hasRole } = useAuth();

  async function handleSignOut() {
    const result = await signOut();
    if (result.error) {
      Alert.alert("Hata", result.error);
      return;
    }
    router.replace("/(auth)/login");
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Hesap</Text>
      <Text style={styles.meta}>{profile?.display_name ?? "İşletme hesabı"}</Text>

      {hasRole("both") ? (
        <Link href="/role-switch" style={styles.link}>
          Müşteri moduna geç
        </Link>
      ) : null}

      <Button
        title="Çıkış Yap"
        variant="secondary"
        onPress={handleSignOut}
        style={styles.signOut}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: "600" },
  meta: { marginTop: 8, fontSize: 16, color: "#374151" },
  link: { marginTop: 16, color: "#2563eb", fontSize: 15 },
  signOut: { marginTop: 24 },
});
