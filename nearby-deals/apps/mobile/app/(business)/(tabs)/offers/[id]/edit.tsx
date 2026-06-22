import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";

/**
 * Edit offer — same form as new, pre-filled.
 * Can cancel offer (status → cancelled).
 */
export default function EditOfferScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Teklifi Düzenle #{id}</Text>
      {/* <OfferForm mode="edit" offerId={id} /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: "600" },
});
