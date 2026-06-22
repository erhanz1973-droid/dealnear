import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams, Link } from "expo-router";

/**
 * Offer detail (owner) — stats + edit entry.
 */
export default function OfferOwnerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Teklif #{id}</Text>
      {/* <OfferStats views claims favorites /> */}
      <Link href={`/(business)/(tabs)/offers/${id}/edit`} style={styles.link}>
        Düzenle
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 22, fontWeight: "600" },
  link: { marginTop: 16, color: "#2563eb" },
});
