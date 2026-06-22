import { View, Text, StyleSheet } from "react-native";

/**
 * Favorites
 *
 * Data: favorite_offers + favorite_businesses joined with offers/businesses
 * UI: segmented control — Teklifler | İşletmeler
 */
export default function FavoritesScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Favorilerim</Text>
      {/* <FavoriteOffersList /> */}
      {/* <FavoriteBusinessesList /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: "600" },
});
