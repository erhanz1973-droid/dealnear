import { View, Text, StyleSheet } from "react-native";

/**
 * Discover (list home)
 *
 * Data: get_nearby_offers RPC + LocationContext coords
 * UI: CategoryChips, OfferList, pull-to-refresh
 * Nav: tap card → /offer/[id]
 */
export default function DiscoverScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Yakınındaki Fırsatlar</Text>
      {/* <CategoryChips /> */}
      {/* <OfferList source="list" /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: "600", marginBottom: 12 },
});
