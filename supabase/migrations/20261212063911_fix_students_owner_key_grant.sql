/*
# Fix students column grants

1. Changes
- The browser generates the owner_key itself at sign-up (stored in
  localStorage), so INSERT on students must include the owner_key column.
- This migration replaces the column-restricted INSERT/UPDATE grants with
  ones that cover owner_key as well.

2. Security
- No policy changes; grants only, scoped to the columns the app writes.
*/

GRANT INSERT (owner_key, full_name, email, campus_id, campus_name, lat, lng) ON students TO anon, authenticated;
GRANT UPDATE (owner_key, full_name, email, campus_id, campus_name, lat, lng) ON students TO anon, authenticated;
