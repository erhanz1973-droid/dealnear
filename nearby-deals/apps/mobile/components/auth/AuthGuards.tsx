import { Redirect } from "expo-router";
import type { ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen />;
  if (!session) return <Redirect href="/(auth)/login" />;

  return <>{children}</>;
}

export function GuestOnly({ children }: { children: ReactNode }) {
  const { session, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen />;
  if (session) return <Redirect href="/" />;

  return <>{children}</>;
}
