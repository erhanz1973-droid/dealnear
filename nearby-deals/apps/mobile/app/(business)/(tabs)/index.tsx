import { View, Text, StyleSheet } from "react-native";

/**
 * Business dashboard
 *
 * Metrics: active offers, views, claims (validation KPIs)
 * Quick actions: new offer, view claims
 */
export default function BusinessDashboardScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Panel</Text>
      {/* <StatsGrid views={} claims={} activeOffers={} /> */}
      {/* <RecentClaimsList /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: "600" },
});
