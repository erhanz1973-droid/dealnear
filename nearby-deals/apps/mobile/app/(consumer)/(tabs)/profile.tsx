import { View, Text, StyleSheet, Alert } from "react-native";
import { Link, router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";

export default function ConsumerProfileScreen() {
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
      <Text style={styles.heading}>Profil</Text>
      <Text style={styles.meta}>{profile?.display_name ?? "Kullanıcı"}</Text>
      <Text style={styles.metaMuted}>{profile?.role}</Text>

      {hasRole(["business_owner", "both"]) ? (
        <Link href="/role-switch" style={styles.link}>
          İşletme moduna geç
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
  meta: { marginTop: 8, fontSize: 16 },
  metaMuted: { marginTop: 4, fontSize: 14, color: "#6b7280" },
  link: { marginTop: 16, color: "#2563eb", fontSize: 15 },
  signOut: { marginTop: 24 },
});
