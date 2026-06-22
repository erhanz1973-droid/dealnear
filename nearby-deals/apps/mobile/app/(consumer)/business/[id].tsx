import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";

/**
 * Business public profile (consumer view)
 *
 * Data: business + active offers list
 * Actions: favorite business, view offers
 */
export default function BusinessDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>İşletme #{id}</Text>
      {/* <BusinessHeader /> */}
      {/* <ActiveOffersList businessId={id} /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 24, fontWeight: "700" },
});
