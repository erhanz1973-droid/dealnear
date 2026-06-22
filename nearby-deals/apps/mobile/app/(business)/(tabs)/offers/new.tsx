import { View, Text, StyleSheet } from "react-native";

/**
 * Create offer wizard
 *
 * Fields: title, type, discount, image upload, starts_at, ends_at, terms
 * Submit → offers insert + storage upload
 */
export default function NewOfferScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Yeni Teklif</Text>
      {/* <OfferForm mode="create" /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: "600" },
});
