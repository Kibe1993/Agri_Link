-- Migration 138: Constrain payment.payment_provider to an enum
-- Fixes: M-17 (payment_provider is unconstrained text).
--
-- What: Creates payment_provider_enum with the single existing value 'mpesa_daraja',
--       then alters payment.payment_provider column type to the enum.
-- Why:  text allows arbitrary values with no referential integrity. The enum prevents
--       typos and enables type-safe joins. Future providers (e.g. 'card') can be added
--       via ALTER TYPE ADD VALUE.
-- Affects: payment.payment_provider column. All existing values are 'mpesa_daraja' (the
--          default from migration 18), so the cast is safe.
-- Existing data: No data loss — all existing values are in the enum.
-- Downtime: ALTER COLUMN TYPE rewrites the table — sub-second on current data volume.
--           Apply during low-traffic window.
-- Rollback: alter table payment alter column payment_provider type text;
-- Verify: INSERT with payment_provider='invalid' → enum violation;
--         existing rows still queryable with payment_provider='mpesa_daraja'.

do $$ begin
  if not exists (select 1 from pg_type where typname = 'payment_provider_enum') then
    create type payment_provider_enum as enum ('mpesa_daraja');
  end if;
end $$;

alter table payment alter column payment_provider drop default;
alter table payment
  alter column payment_provider type payment_provider_enum
  using payment_provider::payment_provider_enum;
alter table payment alter column payment_provider set default 'mpesa_daraja'::payment_provider_enum;