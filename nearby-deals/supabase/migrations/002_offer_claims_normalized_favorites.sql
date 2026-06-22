-- =============================================================================
-- Nearby Deals — 002: offer_claims + get_offer_detail (schema-aligned)
--
-- Prerequisites: 001_initial_schema.sql already applied.
--
-- Verified column map (do not change without checking live DB):
--   profiles:     id, display_name, avatar_url, role, phone,
--                 default_city, default_country, created_at, updated_at
--   categories:   id, slug, name, icon, sort_order, is_active,
--                 created_at, updated_at
--   businesses:   id, owner_id, category_id, name, description, address_line,
--                 city, country_code, latitude, longitude, location,
--                 logo_path, phone, website, is_verified, is_active,
--                 created_at, updated_at
--   offers:       id, business_id, title, description, offer_type,
--                 discount_percent, discount_amount, terms, image_path,
--                 starts_at, ends_at, status, created_at, updated_at
--   offer_views:  id, offer_id, user_id, session_id, source,
--                 viewer_lat, viewer_lng, created_at, updated_at
--   favorites:    id, user_id, entity_type, offer_id, business_id,
--                 created_at, updated_at
-- =============================================================================

-- -----------------------------------------------------------------------------
-- offer_claims
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offer_claims (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id      UUID NOT NULL REFERENCES public.offers (id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'claimed',
  claimed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  redeemed_at   TIMESTAMPTZ,
  cancelled_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT offer_claims_status_allowed CHECK (
    status IN ('claimed', 'redeemed', 'cancelled', 'expired')
  ),
  CONSTRAINT offer_claims_redeemed_has_timestamp CHECK (
    status <> 'redeemed' OR redeemed_at IS NOT NULL
  ),
  CONSTRAINT offer_claims_cancelled_has_timestamp CHECK (
    status <> 'cancelled' OR cancelled_at IS NOT NULL
  ),
  CONSTRAINT offer_claims_one_per_user_offer UNIQUE (offer_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_offer_claims_offer
  ON public.offer_claims (offer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_offer_claims_user
  ON public.offer_claims (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_offer_claims_status
  ON public.offer_claims (status)
  WHERE status = 'claimed';

DROP TRIGGER IF EXISTS offer_claims_set_updated_at ON public.offer_claims;

CREATE TRIGGER offer_claims_set_updated_at
  BEFORE UPDATE ON public.offer_claims
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.validate_offer_claim_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.offers o
    INNER JOIN public.businesses b ON b.id = o.business_id
    WHERE o.id = NEW.offer_id
      AND o.status = 'active'
      AND o.starts_at <= NOW()
      AND o.ends_at >= NOW()
      AND b.is_active = TRUE
  ) THEN
    RAISE EXCEPTION 'Cannot claim: offer is not active';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS offer_claims_validate_insert ON public.offer_claims;

CREATE TRIGGER offer_claims_validate_insert
  BEFORE INSERT ON public.offer_claims
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_offer_claim_insert();

-- -----------------------------------------------------------------------------
-- get_offer_detail — uses businesses.city (TEXT), not city_id
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_offer_detail(
  p_offer_id UUID,
  p_lat      DOUBLE PRECISION DEFAULT NULL,
  p_lng      DOUBLE PRECISION DEFAULT NULL
)
RETURNS JSON
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
    'offer', row_to_json(o.*),
    'business', json_build_object(
      'id', b.id,
      'name', b.name,
      'description', b.description,
      'address_line', b.address_line,
      'city', b.city,
      'country_code', b.country_code,
      'latitude', b.latitude,
      'longitude', b.longitude,
      'logo_path', b.logo_path,
      'phone', b.phone,
      'website', b.website,
      'category', json_build_object(
        'id', c.id,
        'slug', c.slug,
        'name', c.name
      )
    ),
    'distance_m', CASE
      WHEN p_lat IS NOT NULL AND p_lng IS NOT NULL THEN
        ST_Distance(
          b.location,
          ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
        )
      ELSE NULL
    END,
    'favorite_count', (
      SELECT COUNT(*)::INTEGER
      FROM public.favorites f
      WHERE f.entity_type = 'offer'
        AND f.offer_id = o.id
    ),
    'view_count', (
      SELECT COUNT(*)::INTEGER
      FROM public.offer_views v
      WHERE v.offer_id = o.id
    ),
    'claim_count', (
      SELECT COUNT(*)::INTEGER
      FROM public.offer_claims oc
      WHERE oc.offer_id = o.id
        AND oc.status IN ('claimed', 'redeemed')
    )
  )
  FROM public.offers o
  INNER JOIN public.businesses b ON b.id = o.business_id
  INNER JOIN public.categories c ON c.id = b.category_id
  WHERE o.id = p_offer_id
    AND (
      (
        o.status = 'active'
        AND o.starts_at <= NOW()
        AND o.ends_at >= NOW()
        AND b.is_active = TRUE
      )
      OR b.owner_id = auth.uid()
    );
$$;

-- -----------------------------------------------------------------------------
-- Ensure get_nearby_offers matches businesses.city (idempotent replace)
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
-- RLS: offer_claims
-- -----------------------------------------------------------------------------
ALTER TABLE public.offer_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS offer_claims_user_select_own ON public.offer_claims;
DROP POLICY IF EXISTS offer_claims_user_insert ON public.offer_claims;
DROP POLICY IF EXISTS offer_claims_user_cancel ON public.offer_claims;
DROP POLICY IF EXISTS offer_claims_owner_select ON public.offer_claims;
DROP POLICY IF EXISTS offer_claims_owner_redeem ON public.offer_claims;

CREATE POLICY offer_claims_user_select_own
  ON public.offer_claims
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY offer_claims_user_insert
  ON public.offer_claims
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY offer_claims_user_cancel
  ON public.offer_claims
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND status = 'claimed')
  WITH CHECK (user_id = auth.uid() AND status IN ('claimed', 'cancelled'));

CREATE POLICY offer_claims_owner_select
  ON public.offer_claims
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.offers o
      INNER JOIN public.businesses b ON b.id = o.business_id
      WHERE o.id = offer_claims.offer_id
        AND b.owner_id = auth.uid()
    )
  );

CREATE POLICY offer_claims_owner_redeem
  ON public.offer_claims
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.offers o
      INNER JOIN public.businesses b ON b.id = o.business_id
      WHERE o.id = offer_claims.offer_id
        AND b.owner_id = auth.uid()
    )
  )
  WITH CHECK (status IN ('claimed', 'redeemed', 'cancelled', 'expired'));

-- -----------------------------------------------------------------------------
-- Grants
-- -----------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE ON public.offer_claims TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_offer_detail TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_nearby_offers TO anon, authenticated;

-- =============================================================================
-- Test:
--   SELECT public.get_offer_detail('<offer-uuid>');
--   SELECT * FROM public.get_nearby_offers(41.0082, 28.9784, 5000);
-- =============================================================================
