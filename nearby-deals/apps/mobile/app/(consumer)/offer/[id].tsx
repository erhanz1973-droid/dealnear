import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams, router } from "expo-router";

/**
 * Offer detail
 *
 * Data: get_offer_detail RPC; record offer_views on mount
 * Actions: favorite toggle, claim → /claim/[offerId], open maps directions
 */
export default function OfferDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Teklif #{id}</Text>
      {/* <OfferHero image={...} /> */}
      {/* <OfferTerms /> */}
      {/* <BusinessSummary onPress → /business/[id] /> */}
      <Text style={styles.cta} onPress={() => router.push(`/(consumer)/claim/${id}`)}>
        Teklifi Kullan
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 24, fontWeight: "700" },
  cta: { marginTop: 24, color: "#2563eb", fontWeight: "600", fontSize: 16 },
});
