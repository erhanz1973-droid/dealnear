# Database Schema — Core Entities

Normalized Supabase PostgreSQL design for Nearby Deals MVP.

> **Note:** Application **users** are stored in `public.profiles` (1:1 with `auth.users`). This is standard Supabase practice.

## ER Diagram

```mermaid
erDiagram
  auth_users ||--|| profiles : id
  profiles ||--o{ businesses : owner_id
  profiles ||--o{ offer_views : user_id
  profiles ||--o{ offer_claims : user_id
  profiles ||--o{ favorite_offers : user_id
  profiles ||--o{ favorite_businesses : user_id
  categories ||--o{ businesses : category_id
  cities ||--o{ businesses : city_id
  businesses ||--o{ offers : business_id
  businesses ||--o{ favorite_businesses : business_id
  offers ||--o{ offer_views : offer_id
  offers ||--o{ offer_claims : offer_id
  offers ||--o{ favorite_offers : offer_id
```

## Tables

| Table | PK | Tenant key | Purpose |
|-------|-----|------------|---------|
| `profiles` | `id` (= `auth.uid()`) | self | User identity, role |
| `categories` | `id` | global | Business taxonomy |
| `businesses` | `id` | `owner_id` | Merchant location + metadata |
| `offers` | `id` | via `business_id` | Time-bound promotions |
| `offer_views` | `id` | via `offer_id` | Discovery analytics |
| `offer_claims` | `id` | `user_id` + via `offer_id` | User claims / redemption |
| `favorite_offers` | `(user_id, offer_id)` | `user_id` | Saved offers |
| `favorite_businesses` | `(user_id, business_id)` | `user_id` | Saved businesses |

## Normalization choices

| Decision | Rationale |
|----------|-----------|
| **Split favorites** | Two junction tables instead of polymorphic `favorites` — proper FKs, simpler queries |
| **No `business_id` on `offer_claims`** | Derived via `offer_id → businesses`; avoids redundancy |
| **`offer_views.session_id`** | Allows anonymous view tracking without a user row |
| **Composite PK on favorites** | Prevents duplicates; no surrogate `id` needed |

## RLS summary

| Table | SELECT | INSERT | UPDATE | DELETE |
|-------|--------|--------|--------|--------|
| `profiles` | own | trigger | own | — |
| `categories` | public | service | service | service |
| `businesses` | public (active) | owner | owner | owner |
| `offers` | public (active) + owner all | owner | owner | owner |
| `offer_views` | owner stats + own | anyone | — | — |
| `offer_claims` | own + business owner | user (active offer) | user cancel / owner redeem | — |
| `favorite_offers` | own | own | — | own |
| `favorite_businesses` | own | own | — | own |

## Migrations

1. `001_initial_schema.sql` — base tables, geo RPC, storage
2. `002_offer_claims_normalized_favorites.sql` — claims + normalized favorites

Greenfield: run both in order, then `seed.sql`.

## TypeScript

Types live in `types/database.ts`. Regenerate from Supabase CLI when schema changes:

```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > types/database.ts
```

Use with client:

```typescript
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../types/database";

export const supabase = createClient<Database>(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
);
```
