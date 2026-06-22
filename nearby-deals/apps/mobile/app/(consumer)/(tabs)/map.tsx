import { View, Text, StyleSheet } from "react-native";

/**
 * Map view
 *
 * Data: same get_nearby_offers; cluster markers by business
 * UI: DealMap, DealMarker, bottom sheet on pin tap
 * Nav: sheet CTA → /offer/[id]
 */
export default function MapScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.placeholder}>Harita — Google Maps</Text>
      {/* <DealMap offers={offers} onMarkerPress={...} /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  placeholder: { padding: 24, opacity: 0.5 },
});
