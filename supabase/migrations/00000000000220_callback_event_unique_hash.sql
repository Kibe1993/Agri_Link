-- Migration 220: Add unique constraint on callback_event.payload_hash
-- Fixes: V9 — duplicate callback rows possible under concurrent delivery.
-- A unique constraint on payload_hash prevents duplicate callbacks from being
-- processed twice. The existing index (migration 18, line 34) is non-unique.

-- First, remove any existing duplicates (keep the earliest by created_at).
-- This is safe because duplicates are exact replays of the same payload.
delete from callback_event
  where id in (
    select id from (
      select
        id,
        row_number() over (
          partition by payload_hash
          order by created_at asc
        ) as rn
      from callback_event
    ) ranked
    where rn > 1
  );

-- Replace the non-unique index with a unique constraint.
drop index if exists idx_callback_event_hash;
alter table callback_event
  add constraint callback_event_payload_hash_unique unique (payload_hash);

notify pgrst, 'reload schema';