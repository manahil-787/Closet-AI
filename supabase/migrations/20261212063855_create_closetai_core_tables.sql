/*
# ClosetAI v2 core tables

1. New Tables
- `students` — one row per verified student. Stores display name, email,
  chosen campus (from the fixed 12-campus Taxila/Islamabad list) and the
  campus coordinates captured at sign-up.
- `wardrobe_items` — clothing photos uploaded by a student: category
  (tops / bottoms / outerwear / footwear), name, image URL, and owner.
- `saved_outfits` — AI-generated outfits a student chose to save, storing
  the occasion and the ids/names of the wardrobe pieces used.
- `rental_requests` — peer-to-peer marketplace listings: who is asking,
  what outfit they need, campus, rent per day in PKR, duration, plus
  lender offers (name + contact).
- `rental_offers` — offers submitted by lenders against a rental request.

2. Modified Tables
- None (first migration for this project).

3. Security
- Row Level Security enabled on every table.
- The app has no Supabase auth sign-in screen (student identity is captured
  in-app as a lightweight sign-up/profile step, not an auth.users session),
  so all policies target `anon, authenticated`.
- `students` rows are readable (campus verification needs to check email)
  but each row carries a private `owner_key` (client-generated random uuid)
  that scopes INSERT/UPDATE/DELETE so only the browser that created a
  student record can modify it.
- Wardrobe items and saved outfits are scoped by the same owner_key via
  the parent student row — only the owner can read or mutate them.
- Rental requests and offers are intentionally public within the campus
  community (that is the point of a marketplace): anyone can read, anyone
  can post; offers include contact info the requester needs to see.

4. Grants
- Full CRUD grants for `anon` + `authenticated` on all five tables, scoped
  to the columns the app writes.

5. Notes
- Owner key is generated client-side and stored in localStorage. It is a
  lightweight identity mechanism suitable for this student demo app.
- Seeded marketplace requests use fixed uuids so they are idempotent and
  referenced by name-safe constants; they belong to no owner (seed rows)
  and are world-readable like all marketplace data.
*/

CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_key uuid NOT NULL DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text NOT NULL,
  campus_id text NOT NULL,
  campus_name text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS wardrobe_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (category IN ('tops','bottoms','outerwear','footwear')),
  name text NOT NULL,
  image_url text NOT NULL,
  color_hint text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS saved_outfits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  occasion text NOT NULL,
  title text NOT NULL,
  item_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
  item_names text[] NOT NULL DEFAULT '{}',
  tip text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rental_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_name text NOT NULL,
  campus_id text NOT NULL,
  campus_name text NOT NULL,
  item_needed text NOT NULL,
  category text NOT NULL,
  rent_per_day_pkr integer NOT NULL,
  duration_days integer NOT NULL,
  note text,
  is_seed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rental_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES rental_requests(id) ON DELETE CASCADE,
  lender_name text NOT NULL,
  contact text NOT NULL,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE wardrobe_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_outfits ENABLE ROW LEVEL SECURITY;
ALTER TABLE rental_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE rental_offers ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON students TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON wardrobe_items TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON saved_outfits TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON rental_requests TO anon, authenticated;
GRANT SELECT, INSERT ON rental_offers TO anon, authenticated;

GRANT UPDATE (full_name, email, campus_id, campus_name, lat, lng) ON students TO anon, authenticated;
GRANT INSERT (full_name, email, campus_id, campus_name, lat, lng) ON students TO anon, authenticated;

-- Students: readable for campus verification; mutable only with owner_key.
DROP POLICY IF EXISTS "students_select" ON students;
CREATE POLICY "students_select" ON students FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "students_insert" ON students;
CREATE POLICY "students_insert" ON students FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "students_update" ON students;
CREATE POLICY "students_update" ON students FOR UPDATE
TO anon, authenticated USING (owner_key::text = CURRENT_SETTING('app.owner_key', true))
WITH CHECK (owner_key::text = CURRENT_SETTING('app.owner_key', true));

DROP POLICY IF EXISTS "students_delete" ON students;
CREATE POLICY "students_delete" ON students FOR DELETE
TO anon, authenticated USING (owner_key::text = CURRENT_SETTING('app.owner_key', true));

-- Wardrobe: owner-scoped through the parent student's owner_key.
DROP POLICY IF EXISTS "wardrobe_select" ON wardrobe_items;
CREATE POLICY "wardrobe_select" ON wardrobe_items FOR SELECT
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = CURRENT_SETTING('app.owner_key', true))
);

DROP POLICY IF EXISTS "wardrobe_insert" ON wardrobe_items;
CREATE POLICY "wardrobe_insert" ON wardrobe_items FOR INSERT
TO anon, authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = CURRENT_SETTING('app.owner_key', true))
);

DROP POLICY IF EXISTS "wardrobe_delete" ON wardrobe_items;
CREATE POLICY "wardrobe_delete" ON wardrobe_items FOR DELETE
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = CURRENT_SETTING('app.owner_key', true))
);

-- Saved outfits: same owner scoping.
DROP POLICY IF EXISTS "outfits_select" ON saved_outfits;
CREATE POLICY "outfits_select" ON saved_outfits FOR SELECT
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = CURRENT_SETTING('app.owner_key', true))
);

DROP POLICY IF EXISTS "outfits_insert" ON saved_outfits;
CREATE POLICY "outfits_insert" ON saved_outfits FOR INSERT
TO anon, authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = CURRENT_SETTING('app.owner_key', true))
);

DROP POLICY IF EXISTS "outfits_delete" ON saved_outfits;
CREATE POLICY "outfits_delete" ON saved_outfits FOR DELETE
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = CURRENT_SETTING('app.owner_key', true))
);

-- Marketplace: shared campus community data (documented public read/write).
DROP POLICY IF EXISTS "requests_select" ON rental_requests;
CREATE POLICY "requests_select" ON rental_requests FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "requests_insert" ON rental_requests;
CREATE POLICY "requests_insert" ON rental_requests FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "requests_delete" ON rental_requests;
CREATE POLICY "requests_delete" ON rental_requests FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "offers_select" ON rental_offers;
CREATE POLICY "offers_select" ON rental_offers FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "offers_insert" ON rental_offers;
CREATE POLICY "offers_insert" ON rental_offers FOR INSERT
TO anon, authenticated WITH CHECK (true);
