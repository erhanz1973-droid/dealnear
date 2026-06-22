import type { AuthError, Session, User } from "@supabase/supabase-js";
import type { Profile, UserRole } from "@/types/database";
import { supabase } from "@/lib/supabase";

export type SignUpInput = {
  email: string;
  password: string;
  displayName: string;
  role: Extract<UserRole, "consumer" | "business_owner">;
};

export type AuthResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function mapAuthError(error: AuthError | null, fallback: string): string {
  if (!error) return fallback;
  if (error.message.includes("Invalid login credentials")) {
    return "E-posta veya şifre hatalı.";
  }
  if (error.message.includes("User already registered")) {
    return "Bu e-posta adresi zaten kayıtlı.";
  }
  if (error.message.includes("Password should be at least")) {
    return "Şifre en az 6 karakter olmalıdır.";
  }
  return error.message;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.warn("[auth] fetchProfile failed:", error.message);
    return null;
  }

  return data;
}

/** Trigger race: profile may not exist immediately after sign-up */
export async function fetchProfileWithRetry(
  userId: string,
  attempts = 5,
): Promise<Profile | null> {
  for (let i = 0; i < attempts; i += 1) {
    const profile = await fetchProfile(userId);
    if (profile) return profile;
    await new Promise((r) => setTimeout(r, 300 * (i + 1)));
  }
  return null;
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthResult<{ session: Session; user: User; profile: Profile | null }>> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error || !data.session || !data.user) {
    return { ok: false, error: mapAuthError(error, "Giriş yapılamadı.") };
  }

  const profile = await fetchProfile(data.user.id);
  return {
    ok: true,
    data: { session: data.session, user: data.user, profile },
  };
}

export async function signUpWithEmail(
  input: SignUpInput,
): Promise<
  AuthResult<{
    session: Session | null;
    user: User;
    profile: Profile | null;
    needsEmailConfirmation: boolean;
  }>
> {
  const email = input.email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: {
        role: input.role,
        display_name: input.displayName.trim(),
      },
    },
  });

  if (error || !data.user) {
    return { ok: false, error: mapAuthError(error, "Kayıt oluşturulamadı.") };
  }

  const needsEmailConfirmation = !data.session;
  const profile = data.session
    ? await fetchProfileWithRetry(data.user.id)
    : null;

  return {
    ok: true,
    data: {
      session: data.session,
      user: data.user,
      profile,
      needsEmailConfirmation,
    },
  };
}

export async function signOut(): Promise<AuthResult<null>> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { ok: false, error: mapAuthError(error, "Çıkış yapılamadı.") };
  }
  return { ok: true, data: null };
}

export async function resetPassword(email: string): Promise<AuthResult<null>> {
  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
  );
  if (error) {
    return { ok: false, error: mapAuthError(error, "Şifre sıfırlama gönderilemedi.") };
  }
  return { ok: true, data: null };
}

export async function updateProfile(
  userId: string,
  patch: { display_name?: string; phone?: string | null },
): Promise<AuthResult<Profile>> {
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("id", userId)
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? "Profil güncellenemedi." };
  }
  return { ok: true, data };
}
