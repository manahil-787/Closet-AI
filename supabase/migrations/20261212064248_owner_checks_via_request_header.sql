/*
# Switch owner checks to request header

1. Changes
- The browser client cannot run per-request SET commands over the Data API,
  so the previous `current_setting('app.owner_key')` ownership checks would
  never match. Postgres CAN read HTTP request headers via
  `current_setting('request.headers', true)::json`.
- All owner-scoped policies (students update/delete, wardrobe and saved
  outfit select/insert/delete) now compare the row's owner_key against the
  `x-owner-key` header that the app sends with every request.

2. Security
- Same ownership model, now actually enforceable: only the browser holding
  the matching owner key can mutate that student's rows.
- Marketplace tables remain intentionally community-readable/writable.
*/

DROP POLICY IF EXISTS "students_update" ON students;
CREATE POLICY "students_update" ON students FOR UPDATE
TO anon, authenticated
USING (owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key')
WITH CHECK (owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key');

DROP POLICY IF EXISTS "students_delete" ON students;
CREATE POLICY "students_delete" ON students FOR DELETE
TO anon, authenticated
USING (owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key');

DROP POLICY IF EXISTS "wardrobe_select" ON wardrobe_items;
CREATE POLICY "wardrobe_select" ON wardrobe_items FOR SELECT
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key')
);

DROP POLICY IF EXISTS "wardrobe_insert" ON wardrobe_items;
CREATE POLICY "wardrobe_insert" ON wardrobe_items FOR INSERT
TO anon, authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key')
);

DROP POLICY IF EXISTS "wardrobe_delete" ON wardrobe_items;
CREATE POLICY "wardrobe_delete" ON wardrobe_items FOR DELETE
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key')
);

DROP POLICY IF EXISTS "outfits_select" ON saved_outfits;
CREATE POLICY "outfits_select" ON saved_outfits FOR SELECT
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key')
);

DROP POLICY IF EXISTS "outfits_insert" ON saved_outfits;
CREATE POLICY "outfits_insert" ON saved_outfits FOR INSERT
TO anon, authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key')
);

DROP POLICY IF EXISTS "outfits_delete" ON saved_outfits;
CREATE POLICY "outfits_delete" ON saved_outfits FOR DELETE
TO anon, authenticated USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_id AND s.owner_key::text = current_setting('request.headers', true)::json->>'x-owner-key')
);
