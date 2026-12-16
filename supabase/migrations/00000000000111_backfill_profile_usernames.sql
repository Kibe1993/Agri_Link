-- Migration 111: Backfill username from slugified full_name
-- Generates URL-safe usernames for existing profiles.
-- Handles collisions by appending -2, -3, etc.
-- Idempotent: only backfills where username is null.

do $$
declare
  rec record;
  base_username text;
  candidate text;
  suffix integer;
begin
  for rec in
    select id, full_name from profile
    where username is null and full_name is not null
  loop
    -- slugify: lowercase, replace non-alphanumeric with hyphens, trim leading/trailing hyphens
    base_username := lower(regexp_replace(regexp_replace(rec.full_name, '[^a-zA-Z0-9]+', '-', 'g'), '^-+|-+$', '', 'g'));

    -- skip if empty after slugification
    if base_username = '' or base_username is null then
      continue;
    end if;

    candidate := base_username;
    suffix := 1;

    -- find unique candidate
    while exists (select 1 from profile where username = candidate and id <> rec.id) loop
      suffix := suffix + 1;
      candidate := base_username || '-' || suffix::text;
    end loop;

    update profile set username = candidate where id = rec.id;
  end loop;
end $$;