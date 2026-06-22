# Nearby Deals — MVP Architecture

Mobile-first SaaS marketplace connecting local businesses with nearby customers through time-limited promotions.

**MVP goal:** Validate two hypotheses — businesses will publish deals; users will discover nearby deals.

---

## 1. System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     React Native (Expo)                          │
│  Auth │ Map/List │ Business Portal │ Favorites │ Offer Detail   │
│              React Context (→ Zustand later)                     │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTPS (Supabase JS client)
┌──────────────────────────▼──────────────────────────────────────┐
│                        Supabase                                  │
│  ┌──────────┐ ┌──────────┐ ┌───────────┐ ┌──────────────────┐ │
│  │   Auth   │ │ Postgres │ │  Storage  │ │ Realtime (offers)│ │
│  │  (JWT)   │ │ + PostGIS│ │  images   │ │                  │ │
│  └──────────┘ └────┬─────┘ └───────────┘ └──────────────────┘ │
│                    │ RPC: get_nearby_offers, search_offers       │
│              Edge Functions (optional Phase 2)                   │
└─────────────────────────────────────────────────────────────────┘
                           │
                    Google Maps SDK
```

### Design principles

| Principle | Choice |
|-----------|--------|
| **Multi-tenancy** | `businesses.owner_id = auth.uid()`; offers inherit via `business_id` |
| **Geo search** | PostGIS `geography(POINT)` on `businesses`; RPC for radius queries |
| **Multi-city** | `cities` + `country_code`; filter by city or bounding box |
| **Categories** | Lookup table with `slug`; seed data + admin insert later |
| **Offline-ready** | UUID PKs, `updated_at` on all entities; sync layer in Phase 2 |
| **Public read** | Active offers readable by `anon` + `authenticated`; writes owner-only |

### User roles (single `profiles` table)

- **Consumer** — browse, favorite, view offers
- **Business owner** — manage businesses and offers (same account can be both)

Role stored in `profiles.role`: `consumer` | `business_owner` | `both`.

Business onboarding sets role to `business_owner` or `both`.

---

## 2. Database Schema

See `supabase/migrations/001_initial_schema.sql` for the full paste-ready script.

### Entity relationship

```
auth.users ──1:1── profiles
profiles ──1:N── businesses ──N:1── categories
                      │
                      └──1:N── offers
profiles ──N:M── offers/businesses (via favorites)
offers ──1:N── offer_views
cities ──1:N── businesses
```

### Table summary

| Table | Purpose |
|-------|---------|
| `cities` | Multi-city expansion; timezone, country, map center |
| `categories` | Expandable taxonomy (cafe, restaurant, …) |
| `profiles` | User identity, role, preferences |
| `businesses` | Location, category, owner, PostGIS point |
| `offers` | Time-bound promotions with type + status |
| `favorites` | Polymorphic: offer or business per user |
| `offer_views` | Lightweight analytics for validation metrics |

### Offer types (CHECK constraint)

`discount` | `happy_hour` | `bogo` | `free_with_purchase` | `special_event` | `student`

### Offer status

| Status | Meaning |
|--------|---------|
| `draft` | Not visible publicly |
| `scheduled` | `starts_at` in future |
| `active` | Public, within time window |
| `expired` | Past `ends_at` |
| `cancelled` | Owner removed early |

A cron job or trigger can transition `scheduled → active → expired`. MVP: app + nightly `refresh_offer_statuses()` RPC.

### Geolocation

- `businesses.location` — `geography(POINT, 4326)` generated from lat/lng
- GiST index for `ST_DWithin` radius search
- `get_nearby_offers(lat, lng, radius_m, category_slugs[], city_id)` RPC

### Storage buckets

| Bucket | Path pattern | Access |
|--------|--------------|--------|
| `offer-images` | `{business_id}/{offer_id}.jpg` | Public read; owner write |
| `business-logos` | `{business_id}/logo.jpg` | Public read; owner write |

---

## 3. API Structure

Supabase-first: **no custom Express server for MVP**. Mobile app uses `@supabase/supabase-js` with RLS.

### 3.1 Direct table access (PostgREST)

| Operation | Table | Who |
|-----------|-------|-----|
| CRUD profile | `profiles` | Owner |
| CRUD business | `businesses` | Owner (`owner_id = auth.uid()`) |
| CRUD offer | `offers` | Owner via business join |
| List categories | `categories` | Public |
| List cities | `cities` | Public |
| CRUD favorites | `favorites` | Owner (`user_id = auth.uid()`) |
| Insert view | `offer_views` | Authenticated + anon (session id) |

### 3.2 RPC functions

```sql
-- Primary discovery endpoint
get_nearby_offers(
  p_lat          double precision,
  p_lng          double precision,
  p_radius_m     integer DEFAULT 5000,
  p_category_ids uuid[] DEFAULT NULL,
  p_city_id      uuid DEFAULT NULL,
  p_limit        integer DEFAULT 50,
  p_offset       integer DEFAULT 0
) RETURNS TABLE (...)

-- Offer detail with business + distance
get_offer_detail(
  p_offer_id     uuid,
  p_lat          double precision DEFAULT NULL,
  p_lng          double precision DEFAULT NULL
) RETURNS json

-- Business dashboard
get_my_businesses() RETURNS SETOF businesses

-- Metrics for validation
get_offer_stats(p_offer_id uuid) RETURNS json  -- views, favorites count

-- Nightly / on-demand status refresh
refresh_offer_statuses() RETURNS integer
```

### 3.3 Realtime channels

| Channel | Event | Use |
|---------|-------|-----|
| `offers:city:{city_id}` | INSERT, UPDATE | Live map pins when new deals go active |
| `offers:business:{business_id}` | * | Owner dashboard live updates |

Subscribe only to active offers in user's city to limit fan-out.

### 3.4 Auth flows

| Flow | Method |
|------|--------|
| Sign up (consumer) | `signUp` + metadata `{ role: 'consumer' }` |
| Sign up (business) | `signUp` + metadata `{ role: 'business_owner', shop_name }` |
| Login | `signInWithPassword` or OAuth (Apple/Google — Week 4) |
| Session | `supabase.auth.getSession()` in Context |

Trigger `handle_new_user()` creates `profiles` row on signup.

### 3.5 Example client calls

```typescript
// Nearby deals
const { data } = await supabase.rpc('get_nearby_offers', {
  p_lat: 41.0082,
  p_lng: 28.9784,
  p_radius_m: 3000,
  p_category_ids: [cafeId, restaurantId],
});

// Create offer
const { data: offer } = await supabase.from('offers').insert({
  business_id,
  title: 'Happy Hour 2-for-1',
  offer_type: 'happy_hour',
  starts_at: '2026-06-20T17:00:00Z',
  ends_at: '2026-06-20T20:00:00Z',
  status: 'scheduled',
}).select().single();

// Upload image → update offer.image_path
await supabase.storage.from('offer-images').upload(path, file);
await supabase.from('offers').update({ image_path: path }).eq('id', offer.id);
```

---

## 4. Mobile App Folder Structure

```
nearby-deals/
├── apps/
│   └── mobile/                          # Expo + TypeScript
│       ├── app/                         # Expo Router (file-based)
│       │   ├── (auth)/
│       │   │   ├── login.tsx
│       │   │   └── register.tsx
│       │   ├── (consumer)/
│       │   │   ├── index.tsx            # List home
│       │   │   ├── map.tsx
│       │   │   ├── favorites.tsx
│       │   │   ├── offer/[id].tsx
│       │   │   └── business/[id].tsx
│       │   ├── (business)/
│       │   │   ├── index.tsx            # Dashboard
│       │   │   ├── profile.tsx
│       │   │   ├── offers/
│       │   │   │   ├── index.tsx
│       │   │   │   ├── new.tsx
│       │   │   │   └── [id]/edit.tsx
│       │   │   └── location.tsx         # Map picker
│       │   ├── _layout.tsx
│       │   └── index.tsx                # Role redirect
│       ├── components/
│       │   ├── map/
│       │   │   ├── DealMap.tsx
│       │   │   └── DealMarker.tsx
│       │   ├── offers/
│       │   │   ├── OfferCard.tsx
│       │   │   ├── OfferList.tsx
│       │   │   └── CategoryChips.tsx
│       │   ├── business/
│       │   │   └── BusinessForm.tsx
│       │   └── ui/                      # Button, Input, Sheet, …
│       ├── contexts/
│       │   ├── AuthContext.tsx
│       │   ├── LocationContext.tsx
│       │   └── OffersContext.tsx          # Thin; extract to Zustand later
│       ├── hooks/
│       │   ├── useNearbyOffers.ts
│       │   ├── useFavorites.ts
│       │   └── useOfferRealtime.ts
│       ├── lib/
│       │   ├── supabase.ts
│       │   ├── storage.ts
│       │   └── geo.ts
│       ├── types/
│       │   ├── database.ts              # Generated from Supabase CLI
│       │   └── index.ts
│       ├── constants/
│       │   ├── categories.ts
│       │   └── config.ts
│       ├── app.json
│       ├── package.json
│       └── tsconfig.json
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   ├── seed.sql                         # categories + pilot city
│   └── config.toml
└── docs/
    └── ARCHITECTURE.md                  # This file
```

### Context → Zustand migration path

Keep **domain boundaries** identical:

```
AuthStore      ← AuthContext
LocationStore  ← LocationContext
OffersStore    ← OffersContext (nearby cache, filters)
```

Hooks (`useNearbyOffers`) call the store interface, not Context directly — swap implementation in one PR.

---

## 5. Four-Week Development Roadmap

**Team assumption:** 2 developers (1 mobile-focused, 1 backend/Supabase-focused), part-time designer optional.

### Week 1 — Foundation & Auth

| Day | Backend | Mobile |
|-----|---------|--------|
| 1–2 | Supabase project, run migration, seed categories + Istanbul | Expo init, TS, Supabase client, env |
| 3 | RLS testing, `handle_new_user` trigger | Auth screens, AuthContext |
| 4 | Storage buckets + policies | Navigation shell (consumer vs business tabs) |
| 5 | `get_nearby_offers` RPC stub with test data | Location permission + LocationContext |

**Deliverable:** User can sign up, log in, see empty home screen with location.

### Week 2 — Business Portal

| Day | Backend | Mobile |
|-----|---------|--------|
| 1–2 | Business CRUD policies verified | Business profile form, category picker |
| 3 | Map location → lat/lng insert | Google Maps location picker |
| 4 | Offer CRUD + image upload | Create / edit / delete offer screens |
| 5 | `refresh_offer_statuses`, offer validation | Offer list dashboard, status badges |

**Deliverable:** Business owner can register business, pin on map, publish scheduled offer with image.

### Week 3 — Consumer Discovery

| Day | Backend | Mobile |
|-----|---------|--------|
| 1–2 | Optimize geo RPC, indexes | List view + OfferCard |
| 3 | Category filter in RPC | Map view with markers |
| 4 | `get_offer_detail`, record `offer_views` | Offer detail page |
| 5 | Favorites RLS + unique constraints | Favorites screen, heart toggle |

**Deliverable:** Consumer sees nearby active deals on map and list, filters by category, saves favorites.

### Week 4 — Polish, Realtime & Launch

| Day | Backend | Mobile |
|-----|---------|--------|
| 1 | Realtime publication on `offers` | Subscribe to city channel, refresh pins |
| 2 | `get_offer_stats` for pilot metrics | Business view counts on dashboard |
| 3 | Edge cases: expired offers, empty states | Error handling, pull-to-refresh |
| 4 | TestFlight / Internal testing build | EAS build, env prod |
| 5 | Pilot onboarding (5–10 businesses) | Bug fixes, analytics events |

**Deliverable:** Testable MVP in one pilot city (e.g. Istanbul Kadıköy).

---

## 6. Validation Metrics (MVP)

Track in Supabase + simple admin SQL / Metabase later:

| Metric | Source |
|--------|--------|
| Businesses registered | `COUNT(businesses)` |
| Offers published | `COUNT(offers)` |
| Active offers now | `offers WHERE status = 'active'` |
| Offer views | `COUNT(offer_views)` |
| Favorites | `COUNT(favorites)` |
| DAU with location search | RPC call logs / client event |

**Success threshold (example):** 10 businesses, 30+ offers in 2 weeks, 200+ offer detail views.

---

## 7. Explicitly Out of Scope (MVP)

Cashback, loyalty, payments, QR validation, referrals, AI, coupons, subscriptions — **no tables, no stubs**.

---

## 8. Future Expansion Hooks

| Hook | How |
|------|-----|
| New city | Insert `cities` row, enable in app city picker |
| New category | Insert `categories` row (no migration) |
| i18n | `categories.name_i18n jsonb` or separate `category_translations` |
| Push notifications | Expo Notifications + `offer_reminders` table (Phase 2) |
| Business verification | `businesses.is_verified` already present |
| Zustand | Replace Context providers; keep hooks API |

---

## 9. Environment Variables

```bash
# apps/mobile/.env
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=
EXPO_PUBLIC_DEFAULT_CITY_SLUG=istanbul
```

---

## 10. Next Step

1. Create Supabase project
2. Run `supabase/migrations/001_initial_schema.sql`
3. Run `supabase/seed.sql`
4. `npx create-expo-app@latest apps/mobile -t expo-template-blank-typescript`
5. Generate types: `npx supabase gen types typescript --project-id <id> > apps/mobile/types/database.ts`
