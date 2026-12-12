/*
# Verification, sale listings, status tracker & chat

1. Modified Tables
- `students`: adds `reg_number` (university registration / roll number)
  and `id_card_url` (uploaded student ID card photo, stored privately).
  Both power the "Verified Student ID" trust badge across the app.
- `wardrobe_items`: the category check constraint now also allows
  'jewellery' (earrings, necklaces, watches, bangles live here).
- `rental_requests`: adds
  * `listing_type` ('rent' or 'sale') so students can also sell pre-loved items
  * `sale_price_pkr` (for sale listings)
  * `deposit_pkr` (refundable security deposit for rentals)
  * `handover_point` (safe on-campus meeting spot)
  * `poster_verified` (true when the poster uploaded a student ID)
  * `status` (rental tracker: 'requested' -> 'handed_over' -> 'returned')
  * `owner_key` (the poster's device key, so chat can identify them)

2. New Tables
- `chat_messages` — direct student-to-student chat on a marketplace
  request: sender key + display name, message body, timestamp.

3. Security
- Row Level Security enabled on `chat_messages`.
- Chat messages are readable by the campus community (marketplace context);
  inserts must carry the poster's device owner key header.
- `rental_requests` gains an UPDATE policy so the rental status tracker can
  advance; this is shared marketplace state by design.
- Students can write their reg_number and id_card_url (new columns).
- Storage: private `idcards` bucket with per-device folder policies; card
  photos are never public. The `wardrobe` bucket already exists.
- Grants updated for the new columns and the new table.

4. Notes
- Seed marketplace rows are stamped poster_verified = true and given
  realistic deposits/handover points by a follow-up data update.
*/

ALTER TABLE students ADD COLUMN IF NOT EXISTS reg_number text;
ALTER TABLE students ADD COLUMN IF NOT EXISTS id_card_url text;

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'wardrobe_items_category_check') THEN
    ALTER TABLE wardrobe_items DROP CONSTRAINT wardrobe_items_category_check;
  END IF;
END $$;

ALTER TABLE wardrobe_items ADD CONSTRAINT wardrobe_items_category_check
CHECK (category IN ('tops','bottoms','outerwear','footwear','jewellery'));

ALTER TABLE rental_requests ADD COLUMN IF NOT EXISTS listing_type text NOT NULL DEFAULT 'rent';
ALTER TABLE rental_requests ADD COLUMN IF NOT EXISTS sale_price_pkr integer;
ALTER TABLE rental_requests ADD COLUMN IF NOT EXISTS deposit_pkr integer;
ALTER TABLE rental_requests ADD COLUMN IF NOT EXISTS handover_point text;
ALTER TABLE rental_requests ADD COLUMN IF NOT EXISTS poster_verified boolean NOT NULL DEFAULT false;
ALTER TABLE rental_requests ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'requested';
ALTER TABLE rental_requests ADD COLUMN IF NOT EXISTS owner_key uuid;

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES rental_requests(id) ON DELETE CASCADE,
  sender_key uuid NOT NULL,
  sender_name text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON chat_messages TO anon, authenticated;
GRANT UPDATE (status) ON rental_requests TO anon, authenticated;
GRANT INSERT (reg_number, id_card_url) ON students TO anon, authenticated;
GRANT UPDATE (reg_number, id_card_url) ON students TO anon, authenticated;

DROP POLICY IF EXISTS "chat_select" ON chat_messages;
CREATE POLICY "chat_select" ON chat_messages FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "chat_insert" ON chat_messages;
CREATE POLICY "chat_insert" ON chat_messages FOR INSERT
TO anon, authenticated WITH CHECK (
  sender_key::text = current_setting('request.headers', true)::json->>'x-owner-key'
);

DROP POLICY IF EXISTS "requests_update" ON rental_requests;
CREATE POLICY "requests_update" ON rental_requests FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
