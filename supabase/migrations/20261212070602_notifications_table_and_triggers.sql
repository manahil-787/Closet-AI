/*
# Notifications for status changes and chat messages

1. New Tables
- `notifications` — one row per alert for a student's device key:
  * `user_key` (uuid) — the recipient's device owner key
  * `title`, `body`, `link` — what happened and where to see it
  * `is_read` (boolean) — cleared when the student opens the bell
  * `created_at`

2. New Functions (triggers)
- `notify_chat_message()` — after a chat message is inserted, notifies the
  listing's owner (unless the sender IS the owner), so lenders' messages
  ring the poster's bell.
- `notify_status_change()` — after a rental request's status changes,
  notifies the listing's owner (unless the actor changing it IS the owner,
  detected from the request's x-owner-key header).

3. Security
- RLS enabled on `notifications`.
- Every policy scopes rows to `user_key` = the caller's x-owner-key header,
  so students only ever see their own alerts.
- Trigger functions are SECURITY DEFINER with a fixed search_path so the
  notification insert always succeeds; EXECUTE revoked from PUBLIC/anon
  since they are only invoked by the triggers.

4. Grants
- SELECT, INSERT, DELETE and column-restricted UPDATE (is_read only) on
  notifications for anon + authenticated.
*/

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_key uuid NOT NULL,
  title text NOT NULL,
  body text,
  link text NOT NULL DEFAULT '/rent',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON notifications TO anon, authenticated;
GRANT UPDATE (is_read) ON notifications TO anon, authenticated;

DROP POLICY IF EXISTS "notifications_select" ON notifications;
CREATE POLICY "notifications_select" ON notifications FOR SELECT
TO anon, authenticated
USING (user_key::text = current_setting('request.headers', true)::json->>'x-owner-key');

DROP POLICY IF EXISTS "notifications_insert" ON notifications;
CREATE POLICY "notifications_insert" ON notifications FOR INSERT
TO anon, authenticated
WITH CHECK (user_key::text = current_setting('request.headers', true)::json->>'x-owner-key');

DROP POLICY IF EXISTS "notifications_update" ON notifications;
CREATE POLICY "notifications_update" ON notifications FOR UPDATE
TO anon, authenticated
USING (user_key::text = current_setting('request.headers', true)::json->>'x-owner-key')
WITH CHECK (user_key::text = current_setting('request.headers', true)::json->>'x-owner-key');

DROP POLICY IF EXISTS "notifications_delete" ON notifications;
CREATE POLICY "notifications_delete" ON notifications FOR DELETE
TO anon, authenticated
USING (user_key::text = current_setting('request.headers', true)::json->>'x-owner-key');

CREATE OR REPLACE FUNCTION notify_chat_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  req rental_requests;
BEGIN
  SELECT * INTO req FROM rental_requests WHERE id = NEW.request_id;
  IF req.owner_key IS NULL OR req.owner_key::text = NEW.sender_key::text THEN
    RETURN NEW;
  END IF;
  INSERT INTO notifications (user_key, title, body, link)
  VALUES (
    req.owner_key,
    '💬 New chat message',
    NEW.sender_name || ' messaged you about "' || left(req.item_needed, 48) || '"',
    '/rent'
  );
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION notify_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  actor text;
BEGIN
  actor := current_setting('request.headers', true)::json->>'x-owner-key';
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.owner_key IS NOT NULL
     AND NEW.owner_key::text <> actor THEN
    INSERT INTO notifications (user_key, title, body, link)
    VALUES (
      NEW.owner_key,
      '🔁 Rental status updated',
      '"' || left(NEW.item_needed, 48) || '" moved to ' || REPLACE(NEW.status, '_', ' '),
      '/rent'
    );
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION notify_chat_message() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION notify_status_change() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS chat_message_notify ON chat_messages;
CREATE TRIGGER chat_message_notify
AFTER INSERT ON chat_messages
FOR EACH ROW EXECUTE FUNCTION notify_chat_message();

DROP TRIGGER IF EXISTS rental_status_notify ON rental_requests;
CREATE TRIGGER rental_status_notify
AFTER UPDATE ON rental_requests
FOR EACH ROW EXECUTE FUNCTION notify_status_change();
