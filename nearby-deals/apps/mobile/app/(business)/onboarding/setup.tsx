import { View, Text, StyleSheet } from "react-native";
import { router } from "expo-router";

/**
 * First-time business onboarding — create business if missing.
 * Shown after register as business_owner or from dashboard guard.
 */
export default function BusinessSetupScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>İşletmeni Ekle</Text>
      <Text style={styles.body}>
        Kategori, adres ve harita konumunu tamamlayarak teklif yayınlamaya başla.
      </Text>
      {/* <BusinessForm onSuccess={() => router.replace("/(business)/(tabs)")} /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  title: { fontSize: 24, fontWeight: "700" },
  body: { marginTop: 12, fontSize: 16, lineHeight: 22, opacity: 0.8 },
});
