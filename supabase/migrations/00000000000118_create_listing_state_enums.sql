-- Migration 118: Create 4 listing state enum types
-- 5-dimensional state decomposition: payment, entitlement, verification, moderation (existing), publication

do $$ begin
  if not exists (select 1 from pg_type where typname = 'payment_state_enum') then
    create type payment_state_enum as enum ('unpaid', 'pending', 'paid', 'failed', 'refunded', 'reversed');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'entitlement_state_enum') then
    create type entitlement_state_enum as enum ('not_applicable', 'eligible', 'consumed', 'exhausted');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'verification_state_enum') then
    create type verification_state_enum as enum ('unverified', 'pending', 'verified', 'rejected');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'publication_state_enum') then
    create type publication_state_enum as enum ('draft', 'unpublished', 'published', 'paused', 'expired');
  end if;
end $$;