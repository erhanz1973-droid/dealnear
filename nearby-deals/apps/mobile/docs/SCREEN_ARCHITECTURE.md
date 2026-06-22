# Screen Architecture — Expo Router MVP

Mobile app lives in `apps/mobile/`. File-based routing via **Expo Router v4**.

## Navigation graph

```mermaid
flowchart TD
  root[index.tsx Auth gate]

  subgraph auth [auth]
    login[login]
    register[register]
  end

  subgraph consumer [consumer]
    subgraph ctabs [tabs]
      discover[index Keşfet]
      map[map]
      favorites[favorites]
      cprofile[profile]
    end
    offer[offer/id]
    biz[business/id]
    claim[claim/offerId]
  end

  subgraph business [business]
    subgraph btabs [tabs]
      dashboard[index Panel]
      subgraph offers [offers stack]
        olist[offers/index]
        onew[offers/new]
        odetail[offers/id]
        oedit[offers/id/edit]
      end
      subgraph bprof [business stack]
        bindex[business/index]
        bloc[business/location]
        bedit[business/edit]
      end
      account[account]
    end
    setup[onboarding/setup]
  end

  roleswitch[role-switch modal]

  root -->|no session| login
  root -->|consumer| discover
  root -->|business_owner| dashboard
  discover --> offer
  map --> offer
  offer --> claim
  offer --> biz
  cprofile --> roleswitch
  account --> roleswitch
  register --> setup
```

## Route groups

| Group | Purpose | Auth |
|-------|---------|------|
| `(auth)` | Login, register | Public |
| `(consumer)` | Discovery UX | Authenticated |
| `(business)` | Merchant portal | Authenticated + owner |
| `role-switch` | Dual-role toggle | `role = both` |

Route groups **do not appear in the URL** — they organize layouts only.

## Screen inventory

### Auth (2)

| File | Screen | Primary data |
|------|--------|--------------|
| `login.tsx` | Giriş | Supabase `signInWithPassword` |
| `register.tsx` | Kayıt | `signUp` + `{ role, display_name }` |

### Consumer — tabs (4)

| File | Screen | Primary data |
|------|--------|--------------|
| `(tabs)/index.tsx` | Keşfet (liste) | `get_nearby_offers` |
| `(tabs)/map.tsx` | Harita | same RPC + Google Maps |
| `(tabs)/favorites.tsx` | Favoriler | `favorite_offers`, `favorite_businesses` |
| `(tabs)/profile.tsx` | Profil | `profiles` update |

### Consumer — stack (3)

| File | Screen | Primary data |
|------|--------|--------------|
| `offer/[id].tsx` | Teklif detay | `get_offer_detail`, `offer_views` insert |
| `business/[id].tsx` | İşletme detay | `businesses` + active `offers` |
| `claim/[offerId].tsx` | Claim modal | `offer_claims` insert |

### Business — tabs (4 + nested stacks)

| File | Screen | Primary data |
|------|--------|--------------|
| `(tabs)/index.tsx` | Panel | aggregates views/claims |
| `offers/*` | Teklif CRUD | `offers` + Storage |
| `business/*` | İşletme profili | `businesses` |
| `(tabs)/account.tsx` | Hesap | auth logout |

### Business — onboarding (1)

| File | Screen | When |
|------|--------|------|
| `onboarding/setup.tsx` | İlk kurulum | No `businesses` row |

## Layout hierarchy

```
app/_layout.tsx              Stack (root providers)
├── index.tsx                Redirect
├── (auth)/_layout.tsx       Stack
├── (consumer)/_layout.tsx   Stack over Tabs
│   ├── (tabs)/_layout.tsx   Tab navigator
│   ├── offer/[id].tsx
│   ├── business/[id].tsx
│   └── claim/[offerId].tsx
├── (business)/_layout.tsx   Stack
│   ├── (tabs)/_layout.tsx   Tab navigator
│   │   ├── offers/_layout.tsx    Stack
│   │   └── business/_layout.tsx  Stack
│   └── onboarding/setup.tsx
└── role-switch.tsx          Modal
```

## Cross-cutting concerns

| Concern | Where |
|---------|--------|
| Session | `AuthContext` → `app/_layout.tsx` |
| GPS | `LocationContext` → consumer layout |
| Nearby cache | `OffersContext` / future Zustand |
| Deep links | `nearbydeals://offer/{id}` → `offer/[id]` |

## Guards (implement in layouts)

```typescript
// (consumer)/_layout.tsx
if (!session) return <Redirect href="/(auth)/login" />;

// (business)/(tabs)/_layout.tsx
if (!session) return <Redirect href="/(auth)/login" />;
if (profile.role === "consumer") return <Redirect href="/(consumer)/(tabs)" />;
if (!hasBusiness) return <Redirect href="/(business)/onboarding/setup" />;
```

## Folder tree

```
apps/mobile/app/
├── _layout.tsx
├── index.tsx
├── role-switch.tsx
├── (auth)/
│   ├── _layout.tsx
│   ├── login.tsx
│   └── register.tsx
├── (consumer)/
│   ├── _layout.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── map.tsx
│   │   ├── favorites.tsx
│   │   └── profile.tsx
│   ├── offer/[id].tsx
│   ├── business/[id].tsx
│   └── claim/[offerId].tsx
└── (business)/
    ├── _layout.tsx
    ├── (tabs)/
    │   ├── _layout.tsx
    │   ├── index.tsx
    │   ├── account.tsx
    │   ├── offers/
    │   │   ├── _layout.tsx
    │   │   ├── index.tsx
    │   │   ├── new.tsx
    │   │   └── [id]/
    │   │       ├── index.tsx
    │   │       └── edit.tsx
    │   └── business/
    │       ├── _layout.tsx
    │       ├── index.tsx
    │       ├── edit.tsx
    │       └── location.tsx
    └── onboarding/
        └── setup.tsx
```

## Supporting folders (not routes)

```
apps/mobile/
├── components/     UI + feature components
├── contexts/       Auth, Location, Offers
├── hooks/          useNearbyOffers, useFavorites, useClaims
├── lib/            supabase, routes, geo
└── constants/      screens, categories
```

## Bootstrap

```bash
cd apps/mobile
npm install
npx expo start
```

Scaffold screens are placeholders — wire Supabase + maps in Week 1–3 per `docs/ARCHITECTURE.md`.
