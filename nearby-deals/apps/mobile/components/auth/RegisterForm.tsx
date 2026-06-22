import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { Link, router } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { RoleToggle } from "@/components/auth/RoleToggle";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { postSignUpHref } from "@/lib/navigation";
import type { UserRole } from "@/types/database";

type RegisterRole = Extract<UserRole, "consumer" | "business_owner">;

export function RegisterForm() {
  const { signUp, isAuthenticating } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<RegisterRole>("consumer");
  const [formError, setFormError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit() {
    setFormError(null);
    setInfo(null);

    if (!displayName.trim() || !email.trim() || !password) {
      setFormError("Ad, e-posta ve şifre zorunludur.");
      return;
    }
    if (password.length < 6) {
      setFormError("Şifre en az 6 karakter olmalıdır.");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Şifreler eşleşmiyor.");
      return;
    }

    const result = await signUp({
      email,
      password,
      displayName: displayName.trim(),
      role,
    });

    if (result.error) {
      setFormError(result.error);
      return;
    }

    if (result.needsEmailConfirmation) {
      setInfo(
        "Doğrulama e-postası gönderildi. Lütfen gelen kutunuzu kontrol edin, ardından giriş yapın.",
      );
      return;
    }

    router.replace(postSignUpHref(role));
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Hesap Oluştur</Text>
        <Text style={styles.subtitle}>Nasıl kullanmak istiyorsun?</Text>

        <RoleToggle value={role} onChange={setRole} />

        <Input
          label="Ad Soyad"
          value={displayName}
          onChangeText={setDisplayName}
          autoComplete="name"
          textContentType="name"
        />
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
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <Input
          label="Şifre (tekrar)"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          autoComplete="new-password"
        />

        {formError ? <Text style={styles.error}>{formError}</Text> : null}
        {info ? <Text style={styles.info}>{info}</Text> : null}

        <Button
          title="Kayıt Ol"
          onPress={handleSubmit}
          loading={isAuthenticating}
        />

        <Link href="/(auth)/login" style={styles.link}>
          Zaten hesabın var mı? Giriş yap
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: 24, paddingTop: 8, paddingBottom: 40 },
  title: { fontSize: 24, fontWeight: "700", color: "#111827" },
  subtitle: { fontSize: 15, marginTop: 6, marginBottom: 16, color: "#6b7280" },
  error: { color: "#ef4444", marginBottom: 12, fontSize: 14 },
  info: { color: "#059669", marginBottom: 12, fontSize: 14, lineHeight: 20 },
  link: { marginTop: 20, textAlign: "center", color: "#2563eb", fontSize: 15 },
});
