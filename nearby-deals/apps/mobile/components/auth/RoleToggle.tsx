import { Pressable, StyleSheet, Text, View } from "react-native";
import type { UserRole } from "@/types/database";

type RegisterRole = Extract<UserRole, "consumer" | "business_owner">;

type Props = {
  value: RegisterRole;
  onChange: (role: RegisterRole) => void;
};

const OPTIONS: { value: RegisterRole; title: string; subtitle: string }[] = [
  {
    value: "consumer",
    title: "Müşteri",
    subtitle: "Yakındaki fırsatları keşfet",
  },
  {
    value: "business_owner",
    title: "İşletme",
    subtitle: "Kampanya ve teklif yayınla",
  },
];

export function RoleToggle({ value, onChange }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.card, active && styles.cardActive]}
          >
            <Text style={[styles.title, active && styles.titleActive]}>
              {option.title}
            </Text>
            <Text style={styles.subtitle}>{option.subtitle}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10, marginBottom: 16 },
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "#fff",
  },
  cardActive: { borderColor: "#2563eb", backgroundColor: "#eff6ff" },
  title: { fontSize: 15, fontWeight: "600", color: "#111827" },
  titleActive: { color: "#1d4ed8" },
  subtitle: { marginTop: 4, fontSize: 12, color: "#6b7280", lineHeight: 16 },
});
