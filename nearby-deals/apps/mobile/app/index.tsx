import { Redirect } from "expo-router";
import { useAuth } from "@/contexts/AuthContext";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { resolveHomeHref } from "@/lib/navigation";

/**
 * Auth gate — session + role → consumer or business home.
 */
export default function IndexScreen() {
  const { session, profile, preferredMode, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  const role = profile?.role ?? "consumer";
  return <Redirect href={resolveHomeHref(role, preferredMode)} />;
}
