import { View, Text, StyleSheet } from "react-native";

/**
 * BusinessForm — create/update business row.
 * Category picker, contact fields, logo upload.
 */
export default function BusinessEditScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>İşletme Bilgileri</Text>
      {/* <BusinessForm /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: "600" },
});
