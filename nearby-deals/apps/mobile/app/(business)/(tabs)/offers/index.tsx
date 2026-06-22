import { View, Text, StyleSheet } from "react-native";
import { Link } from "expo-router";

/**
 * Offer list — all statuses (draft, scheduled, active, expired).
 */
export default function OffersListScreen() {
  return (
    <View style={styles.container}>
      <Link href="/(business)/(tabs)/offers/new" style={styles.fab}>
        + Yeni Teklif
      </Link>
      {/* <OfferManagementList /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  fab: { color: "#2563eb", fontWeight: "600", fontSize: 16 },
});
