-- =============================================================================
-- Nearby Deals — Seed data (run after 001_initial_schema.sql)
-- Categories only (no cities table in current schema).
-- =============================================================================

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
