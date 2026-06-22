import { View, Text, StyleSheet } from "react-native";
import { Link } from "expo-router";

/**
 * Business profile overview — name, category, address, logo.
 * Redirect to onboarding/setup if no business row exists.
 */
export default function BusinessProfileScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>İşletmem</Text>
      <Link href="/(business)/(tabs)/business/edit" style={styles.link}>
        Profili düzenle
      </Link>
      <Link href="/(business)/(tabs)/business/location" style={styles.link}>
        Haritada konum
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: "600" },
  link: { marginTop: 12, color: "#2563eb" },
});
