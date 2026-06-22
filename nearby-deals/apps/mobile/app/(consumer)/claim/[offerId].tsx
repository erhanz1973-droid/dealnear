import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams, router } from "expo-router";

/**
 * Claim offer (modal)
 *
 * Inserts offer_claims row; shows confirmation code / instructions.
 * MVP: no QR — business marks redeemed from dashboard later.
 */
export default function ClaimOfferScreen() {
  const { offerId } = useLocalSearchParams<{ offerId: string }>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Teklifi Kullan</Text>
      <Text style={styles.body}>
        Teklif #{offerId} için claim oluşturulacak.
      </Text>
      {/* <ClaimConfirmButton onSuccess={() => router.back()} /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24 },
  title: { fontSize: 22, fontWeight: "700" },
  body: { marginTop: 12, fontSize: 16, lineHeight: 22 },
});
