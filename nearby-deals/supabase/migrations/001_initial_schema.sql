-- =============================================================================
-- Nearby Deals — Initial Schema (001)
-- Location-based deals marketplace for Supabase PostgreSQL.
--
-- Tables: profiles, categories, businesses, offers, offer_views, favorites
-- Run once in Supabase SQL Editor or via supabase db push.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Extensions
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS postgis;

-- -----------------------------------------------------------------------------
-- Helper: auto-update updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- categories — expandable business taxonomy
-- -----------------------------------------------------------------------------
CREATE TABLE public.categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT NOT NULL,
  name        TEXT NOT NULL,
  icon        TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT categories_slug_unique UNIQUE (slug),
  CONSTRAINT categories_slug_format CHECK (slug ~ '^[a-z0-9_]+$'),
  CONSTRAINT categories_name_not_blank CHECK (BTRIM(name) <> '')
);

CREATE INDEX idx_categories_active_sort
  ON public.categories (is_active, sort_order);

CREATE TRIGGER categories_set_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- profiles — app users (1:1 with auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name    TEXT,
  avatar_url      TEXT,
  role            TEXT NOT NULL DEFAULT 'consumer',
  phone           TEXT,
  default_city    TEXT,
  default_country CHAR(2),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT profiles_role_allowed CHECK (
    role IN ('consumer', 'business_owner', 'both')
  ),
  CONSTRAINT profiles_default_country_upper CHECK (
    default_country IS NULL OR default_country = UPPER(default_country)
  )
);

CREATE INDEX idx_profiles_role ON public.profiles (role);

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- businesses — merchant locations (PostGIS)
-- -----------------------------------------------------------------------------
CREATE TABLE public.businesses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id        UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  category_id     UUID NOT NULL REFERENCES public.categories (id) ON DELETE RESTRICT,
  name            TEXT NOT NULL,
  description     TEXT,
  address_line    TEXT,
  city            TEXT NOT NULL,
  country_code    CHAR(2) NOT NULL DEFAULT 'TR',
  latitude        DOUBLE PRECISION NOT NULL,
  longitude       DOUBLE PRECISION NOT NULL,
  location        geography(POINT, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  ) STORED,
  logo_path       TEXT,
  phone           TEXT,
  website         TEXT,
  is_verified     BOOLEAN NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT businesses_name_not_blank CHECK (BTRIM(name) <> ''),
  CONSTRAINT businesses_city_not_blank CHECK (BTRIM(city) <> ''),
  CONSTRAINT businesses_country_code_upper CHECK (country_code = UPPER(country_code)),
  CONSTRAINT businesses_lat_range CHECK (latitude BETWEEN -90 AND 90),
  CONSTRAINT businesses_lng_range CHECK (longitude BETWEEN -180 AND 180)
);

CREATE INDEX idx_businesses_owner_id ON public.businesses (owner_id);
CREATE INDEX idx_businesses_category_id ON public.businesses (category_id);
CREATE INDEX idx_businesses_city_country ON public.businesses (country_code, city);
CREATE INDEX idx_businesses_active ON public.businesses (is_active) WHERE is_active = TRUE;
CREATE INDEX idx_businesses_location_gist ON public.businesses USING GIST (location);

CREATE TRIGGER businesses_set_updated_at
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- offers — time-bound promotions
-- -----------------------------------------------------------------------------
CREATE TABLE public.offers (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id       UUID NOT NULL REFERENCES public.businesses (id) ON DELETE CASCADE,
  title             TEXT NOT NULL,
  description       TEXT,
  offer_type        TEXT NOT NULL,
  discount_percent  NUMERIC(5, 2),
  discount_amount   NUMERIC(10, 2),
  terms             TEXT,
  image_path        TEXT,
  starts_at         TIMESTAMPTZ NOT NULL,
  ends_at           TIMESTAMPTZ NOT NULL,
  status            TEXT NOT NULL DEFAULT 'draft',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT offers_title_not_blank CHECK (BTRIM(title) <> ''),
  CONSTRAINT offers_type_allowed CHECK (
    offer_type IN (
      'discount',
      'happy_hour',
      'bogo',
      'free_with_purchase',
      'special_event',
      'student'
    )
  ),
  CONSTRAINT offers_status_allowed CHECK (
    status IN ('draft', 'scheduled', 'active', 'expired', 'cancelled')
  ),
  CONSTRAINT offers_time_window CHECK (ends_at > starts_at),
  CONSTRAINT offers_discount_percent_range CHECK (
    discount_percent IS NULL OR (discount_percent > 0 AND discount_percent <= 100)
  ),
  CONSTRAINT offers_discount_amount_non_negative CHECK (
    discount_amount IS NULL OR discount_amount >= 0
  )
);

CREATE INDEX idx_offers_business_id ON public.offers (business_id);
CREATE INDEX idx_offers_status ON public.offers (status);
CREATE INDEX idx_offers_active_window
  ON public.offers (starts_at, ends_at)
  WHERE status IN ('active', 'scheduled');
CREATE INDEX idx_offers_business_status_created
  ON public.offers (business_id, status, created_at DESC);

CREATE TRIGGER offers_set_updated_at
  BEFORE UPDATE ON public.offers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- offer_views — discovery analytics
-- -----------------------------------------------------------------------------
CREATE TABLE public.offer_views (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id    UUID NOT NULL REFERENCES public.offers (id) ON DELETE CASCADE,
  user_id     UUID REFERENCES public.profiles (id) ON DELETE SET NULL,
  session_id  TEXT,
  source      TEXT NOT NULL DEFAULT 'detail',
  viewer_lat  DOUBLE PRECISION,
  viewer_lng  DOUBLE PRECISION,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT offer_views_source_allowed CHECK (
    source IN ('map', 'list', 'detail', 'favorite')
  ),
  CONSTRAINT offer_views_identity CHECK (
    user_id IS NOT NULL OR session_id IS NOT NULL
  ),
  CONSTRAINT offer_views_viewer_lat_range CHECK (
    viewer_lat IS NULL OR viewer_lat BETWEEN -90 AND 90
  ),
  CONSTRAINT offer_views_viewer_lng_range CHECK (
    viewer_lng IS NULL OR viewer_lng BETWEEN -180 AND 180
  )
);

CREATE INDEX idx_offer_views_offer_created
  ON public.offer_views (offer_id, created_at DESC);
CREATE INDEX idx_offer_views_user_created
  ON public.offer_views (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE TRIGGER offer_views_set_updated_at
  BEFORE UPDATE ON public.offer_views
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- favorites — saved offers and businesses (polymorphic)
-- -----------------------------------------------------------------------------
CREATE TABLE public.favorites (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  entity_type   TEXT NOT NULL,
  offer_id      UUID REFERENCES public.offers (id) ON DELETE CASCADE,
  business_id   UUID REFERENCES public.businesses (id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT favorites_entity_type_allowed CHECK (
    entity_type IN ('offer', 'business')
  ),
  CONSTRAINT favorites_entity_xor CHECK (
    (entity_type = 'offer' AND offer_id IS NOT NULL AND business_id IS NULL)
    OR (entity_type = 'business' AND business_id IS NOT NULL AND offer_id IS NULL)
  )
);

CREATE UNIQUE INDEX idx_favorites_user_offer_unique
  ON public.favorites (user_id, offer_id)
  WHERE entity_type = 'offer';

CREATE UNIQUE INDEX idx_favorites_user_business_unique
  ON public.favorites (user_id, business_id)
  WHERE entity_type = 'business';

CREATE INDEX idx_favorites_user_created
  ON public.favorites (user_id, created_at DESC);

CREATE TRIGGER favorites_set_updated_at
  BEFORE UPDATE ON public.favorites
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Sign-up trigger: auth.users → profiles
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
BEGIN
  v_role := COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'role'), ''), 'consumer');

  IF v_role NOT IN ('consumer', 'business_owner', 'both') THEN
    v_role := 'consumer';
  END IF;

  INSERT INTO public.profiles (id, display_name, role, phone)
  VALUES (
    NEW.id,
    NULLIF(BTRIM(COALESCE(
      NEW.raw_user_meta_data ->> 'display_name',
      NEW.raw_user_meta_data ->> 'full_name',
      split_part(COALESCE(NEW.email, ''), '@', 1)
    )), ''),
    v_role,
    NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'phone'), '')
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Geo RPC: nearby active offers
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_nearby_offers(
  p_lat          DOUBLE PRECISION,
  p_lng          DOUBLE PRECISION,
  p_radius_m     INTEGER DEFAULT 5000,
  p_category_ids UUID[] DEFAULT NULL,
  p_city         TEXT DEFAULT NULL,
  p_country_code CHAR(2) DEFAULT NULL,
  p_limit        INTEGER DEFAULT 50,
  p_offset       INTEGER DEFAULT 0
)
RETURNS TABLE (
  offer_id          UUID,
  title             TEXT,
  description       TEXT,
  offer_type        TEXT,
  discount_percent  NUMERIC(5, 2),
  discount_amount   NUMERIC(10, 2),
  image_path        TEXT,
  starts_at         TIMESTAMPTZ,
  ends_at           TIMESTAMPTZ,
  status            TEXT,
  business_id       UUID,
  business_name     TEXT,
  business_lat      DOUBLE PRECISION,
  business_lng      DOUBLE PRECISION,
  category_id       UUID,
  category_slug     TEXT,
  category_name     TEXT,
  city              TEXT,
  country_code      CHAR(2),
  distance_m        DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    o.id,
    o.title,
    o.description,
    o.offer_type,
    o.discount_percent,
    o.discount_amount,
    o.image_path,
    o.starts_at,
    o.ends_at,
    o.status,
    b.id,
    b.name,
    b.latitude,
    b.longitude,
    c.id,
    c.slug,
    c.name,
    b.city,
    b.country_code,
    ST_Distance(
      b.location,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
    ) AS distance_m
  FROM public.offers o
  INNER JOIN public.businesses b ON b.id = o.business_id
  INNER JOIN public.categories c ON c.id = b.category_id
  WHERE o.status = 'active'
    AND o.starts_at <= NOW()
    AND o.ends_at >= NOW()
    AND b.is_active = TRUE
    AND (p_city IS NULL OR b.city ILIKE p_city)
    AND (p_country_code IS NULL OR b.country_code = UPPER(p_country_code))
    AND (p_category_ids IS NULL OR b.category_id = ANY (p_category_ids))
    AND ST_DWithin(
      b.location,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      GREATEST(p_radius_m, 100)
    )
  ORDER BY distance_m ASC
  LIMIT GREATEST(LEAST(p_limit, 100), 1)
  OFFSET GREATEST(p_offset, 0);
$$;

-- -----------------------------------------------------------------------------
-- Offer status maintenance (cron or manual)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.refresh_offer_statuses()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
  v_batch INTEGER;
BEGIN
  UPDATE public.offers
  SET status = 'expired', updated_at = NOW()
  WHERE status IN ('active', 'scheduled')
    AND ends_at < NOW();

  GET DIAGNOSTICS v_batch = ROW_COUNT;
  v_count := v_count + v_batch;

  UPDATE public.offers
  SET status = 'active', updated_at = NOW()
  WHERE status = 'scheduled'
    AND starts_at <= NOW()
    AND ends_at >= NOW();

  GET DIAGNOSTICS v_batch = ROW_COUNT;
  v_count := v_count + v_batch;

  RETURN v_count;
END;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
ALTER TABLE public.categories   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offer_views  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites    ENABLE ROW LEVEL SECURITY;

-- categories: public read
CREATE POLICY categories_public_select
  ON public.categories
  FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

-- profiles: own row
CREATE POLICY profiles_select_own
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY profiles_update_own
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- businesses: public read active; owner write
CREATE POLICY businesses_public_select
  ON public.businesses
  FOR SELECT
  TO anon, authenticated
  USING (is_active = TRUE);

CREATE POLICY businesses_owner_select
  ON public.businesses
  FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY businesses_owner_insert
  ON public.businesses
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY businesses_owner_update
  ON public.businesses
  FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY businesses_owner_delete
  ON public.businesses
  FOR DELETE
  TO authenticated
  USING (owner_id = auth.uid());

-- offers: public read active; owner full access via business
CREATE POLICY offers_public_select_active
  ON public.offers
  FOR SELECT
  TO anon, authenticated
  USING (
    status = 'active'
    AND starts_at <= NOW()
    AND ends_at >= NOW()
    AND EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id = offers.business_id
        AND b.is_active = TRUE
    )
  );

CREATE POLICY offers_owner_select
  ON public.offers
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id = offers.business_id
        AND b.owner_id = auth.uid()
    )
  );

CREATE POLICY offers_owner_insert
  ON public.offers
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id = offers.business_id
        AND b.owner_id = auth.uid()
    )
  );

CREATE POLICY offers_owner_update
  ON public.offers
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id = offers.business_id
        AND b.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id = offers.business_id
        AND b.owner_id = auth.uid()
    )
  );

CREATE POLICY offers_owner_delete
  ON public.offers
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.businesses b
      WHERE b.id = offers.business_id
        AND b.owner_id = auth.uid()
    )
  );

-- offer_views: insert for all; read own or business-owner stats
CREATE POLICY offer_views_insert
  ON public.offer_views
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (TRUE);

CREATE POLICY offer_views_select_own
  ON public.offer_views
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY offer_views_select_owner
  ON public.offer_views
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.offers o
      INNER JOIN public.businesses b ON b.id = o.business_id
      WHERE o.id = offer_views.offer_id
        AND b.owner_id = auth.uid()
    )
  );

-- favorites: own rows only
CREATE POLICY favorites_select_own
  ON public.favorites
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY favorites_insert_own
  ON public.favorites
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY favorites_update_own
  ON public.favorites
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY favorites_delete_own
  ON public.favorites
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON public.categories TO anon, authenticated;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.businesses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.offers TO authenticated;
GRANT SELECT, INSERT ON public.offer_views TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.favorites TO authenticated;

GRANT EXECUTE ON FUNCTION public.set_updated_at() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_nearby_offers TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refresh_offer_statuses TO authenticated;

-- -----------------------------------------------------------------------------
-- Seed categories (MVP)
-- -----------------------------------------------------------------------------
INSERT INTO public.categories (slug, name, icon, sort_order)
VALUES
  ('cafe', 'Cafe', 'coffee', 10),
  ('restaurant', 'Restaurant', 'restaurant', 20),
  ('bar', 'Bar', 'wine', 30),
  ('barber', 'Barber', 'scissors', 40),
  ('beauty_salon', 'Beauty Salon', 'sparkles', 50),
  ('cinema', 'Cinema', 'film', 60),
  ('fitness', 'Fitness', 'dumbbell', 70),
  ('retail', 'Retail', 'shopping-bag', 80),
  ('entertainment', 'Entertainment', 'ticket', 90)
ON CONFLICT (slug) DO NOTHING;

-- =============================================================================
-- Done.
-- Test: SELECT * FROM public.get_nearby_offers(41.0082, 28.9784, 5000);
-- =============================================================================
