import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text } from "react-native";
import { Link, router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { resolveHomeHref } from "@/lib/navigation";

export function LoginForm() {
  const { signIn, isAuthenticating, preferredMode } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit() {
    setFormError(null);

    if (!email.trim() || !password) {
      setFormError("E-posta ve şifre zorunludur.");
      return;
    }

    const result = await signIn(email, password);
    if (result.error) {
      setFormError(result.error);
      return;
    }

    const role = result.profile?.role ?? "consumer";
    router.replace(resolveHomeHref(role, preferredMode));
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <Text style={styles.title}>Nearby Deals</Text>
      <Text style={styles.subtitle}>Yakınındaki fırsatları keşfet</Text>

      <Input
        label="E-posta"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Input
        label="Şifre"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        textContentType="password"
      />

      {formError ? <Text style={styles.error}>{formError}</Text> : null}

      <Button
        title="Giriş Yap"
        onPress={handleSubmit}
        loading={isAuthenticating}
        style={styles.submit}
      />

      <Link href="/(auth)/register" style={styles.link}>
        Hesabın yok mu? Kayıt ol
      </Link>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24 },
  title: { fontSize: 28, fontWeight: "700", color: "#111827" },
  subtitle: { fontSize: 16, marginTop: 8, marginBottom: 24, color: "#6b7280" },
  error: { color: "#ef4444", marginBottom: 12, fontSize: 14 },
  submit: { marginTop: 4 },
  link: { marginTop: 20, textAlign: "center", color: "#2563eb", fontSize: 15 },
});
