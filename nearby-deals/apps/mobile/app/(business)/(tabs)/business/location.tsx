import { View, Text, StyleSheet } from "react-native";

/**
 * Map location picker — draggable pin → latitude/longitude.
 * Used on first setup and when business moves.
 */
export default function BusinessLocationScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.placeholder}>Harita — pin sürükle</Text>
      {/* <LocationPicker onConfirm={saveBusinessLocation} /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  placeholder: { padding: 24, opacity: 0.5 },
});
