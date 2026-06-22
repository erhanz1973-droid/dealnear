# Supabase Auth — Nearby Deals Mobile

## Flow

```mermaid
sequenceDiagram
  participant App
  participant AuthContext
  participant Supabase
  participant DB as profiles

  App->>AuthContext: bootstrap getSession()
  AuthContext->>Supabase: auth.getSession()
  AuthContext->>DB: fetchProfile(userId)
  Supabase-->>AuthContext: onAuthStateChange

  Note over App,DB: Sign up
  App->>Supabase: signUp(email, password, metadata)
  Supabase->>DB: trigger handle_new_user
  AuthContext->>DB: fetchProfileWithRetry

  Note over App,DB: Sign in
  App->>Supabase: signInWithPassword
  AuthContext->>DB: fetchProfile
  App->>App: resolveHomeHref(role)
```

## Files

| File | Role |
|------|------|
| `lib/supabase.ts` | Client + SecureStore session persistence |
| `lib/auth.ts` | signIn, signUp, signOut, fetchProfile |
| `contexts/AuthContext.tsx` | Session state, profile, preferred mode |
| `components/auth/AuthGuards.tsx` | `RequireAuth`, `GuestOnly` |
| `components/auth/LoginForm.tsx` | Login UI |
| `components/auth/RegisterForm.tsx` | Register + role metadata |
| `app/index.tsx` | Root redirect by role |

## Environment

Copy `.env.example` → `.env`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

Restart Expo after changing env vars.

## Supabase Dashboard

1. **Authentication → Providers** — enable Email
2. **Authentication → URL Configuration** — add app scheme if using deep links
3. Confirm `handle_new_user` trigger exists (`001_initial_schema.sql`)
4. Optional: disable email confirmation for dev (**Auth → Providers → Email**)

## Register metadata

```json
{
  "role": "consumer | business_owner",
  "display_name": "Ada Lovelace"
}
```

## Route guards

| Layout | Guard |
|--------|-------|
| `(auth)` | `GuestOnly` — logged-in users → `/` |
| `(consumer)` | `RequireAuth` — business_owner-only → business tabs |
| `(business)` | `RequireAuth` — consumer-only → consumer tabs |

## Dual role (`both`)

Use `role-switch` modal + `preferredMode` in AsyncStorage.

## Sign out

Profile / Account screens call `signOut()` → `router.replace('/(auth)/login')`.
