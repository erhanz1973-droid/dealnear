import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import type { Profile, UserRole } from "@/types/database";
import {
  fetchProfile,
  fetchProfileWithRetry,
  signInWithEmail,
  signOut as authSignOut,
  signUpWithEmail,
  updateProfile as authUpdateProfile,
  type SignUpInput,
} from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import {
  loadPreferredMode,
  savePreferredMode,
} from "@/lib/navigation";
import type { PreferredMode } from "@/constants/storage";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  isLoading: boolean;
  isAuthenticating: boolean;
  preferredMode: PreferredMode | null;
  signIn: (email: string, password: string) => Promise<{
    error?: string;
    profile?: Profile | null;
  }>;
  signUp: (input: SignUpInput) => Promise<{
    error?: string;
    needsEmailConfirmation?: boolean;
  }>;
  signOut: () => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: {
    display_name?: string;
    phone?: string | null;
  }) => Promise<{ error?: string }>;
  setPreferredMode: (mode: PreferredMode) => Promise<void>;
  hasRole: (role: UserRole | UserRole[]) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [preferredMode, setPreferredModeState] = useState<PreferredMode | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const refreshProfile = useCallback(async () => {
    const currentUser = (await supabase.auth.getUser()).data.user;
    if (!currentUser) {
      setProfile(null);
      return;
    }
    const row = await fetchProfile(currentUser.id);
    setProfile(row);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      const [sessionResult, mode] = await Promise.all([
        supabase.auth.getSession(),
        loadPreferredMode(),
      ]);

      if (!mounted) return;

      const nextSession = sessionResult.data.session ?? null;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setPreferredModeState(mode);

      if (nextSession?.user) {
        const row = await fetchProfile(nextSession.user.id);
        if (mounted) setProfile(row);
      }

      if (mounted) setIsLoading(false);
    }

    bootstrap();

    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        setSession(nextSession);
        setUser(nextSession?.user ?? null);

        if (nextSession?.user) {
          const row = await fetchProfile(nextSession.user.id);
          setProfile(row);
        } else {
          setProfile(null);
        }
      },
    );

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setIsAuthenticating(true);
    try {
      const result = await signInWithEmail(email, password);
      if (!result.ok) return { error: result.error };
      setSession(result.data.session);
      setUser(result.data.user);
      setProfile(result.data.profile);
      return { profile: result.data.profile };
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    setIsAuthenticating(true);
    try {
      const result = await signUpWithEmail(input);
      if (!result.ok) return { error: result.error };

      if (result.data.session) {
        setSession(result.data.session);
        setUser(result.data.user);
      }

      const profileRow =
        result.data.profile ??
        (result.data.session
          ? await fetchProfileWithRetry(result.data.user.id)
          : null);

      setProfile(profileRow);

      return {
        needsEmailConfirmation: result.data.needsEmailConfirmation,
      };
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setIsAuthenticating(true);
    try {
      const result = await authSignOut();
      if (!result.ok) return { error: result.error };
      setSession(null);
      setUser(null);
      setProfile(null);
      return {};
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const updateProfile = useCallback(
    async (patch: { display_name?: string; phone?: string | null }) => {
      if (!user) return { error: "Oturum bulunamadı." };
      const result = await authUpdateProfile(user.id, patch);
      if (!result.ok) return { error: result.error };
      setProfile(result.data);
      return {};
    },
    [user],
  );

  const setPreferredMode = useCallback(async (mode: PreferredMode) => {
    await savePreferredMode(mode);
    setPreferredModeState(mode);
  }, []);

  const hasRole = useCallback(
    (role: UserRole | UserRole[]) => {
      if (!profile) return false;
      const roles = Array.isArray(role) ? role : [role];
      if (roles.includes(profile.role)) return true;
      if (profile.role === "both") return true;
      return false;
    },
    [profile],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      profile,
      isLoading,
      isAuthenticating,
      preferredMode,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      updateProfile,
      setPreferredMode,
      hasRole,
    }),
    [
      session,
      user,
      profile,
      isLoading,
      isAuthenticating,
      preferredMode,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      updateProfile,
      setPreferredMode,
      hasRole,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
