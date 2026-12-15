-- Create subscription enums.
-- Dependencies: none.
-- Rollback: DROP TYPE for both.

do $$ begin
  if not exists (select 1 from pg_type where typname = 'subscription_package_enum') then
    create type subscription_package_enum as enum ('starter', 'growth', 'premium');
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'subscription_status_enum') then
    create type subscription_status_enum as enum ('active', 'expired', 'cancelled', 'suspended');
  end if;
end $$;