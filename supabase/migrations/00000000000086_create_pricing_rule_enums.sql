-- Create pricing_rule enums.
-- Dependencies: none.
-- Rollback: DROP TYPE.

do $$ begin
  if not exists (select 1 from pg_type where typname = 'pricing_action_enum') then
    create type pricing_action_enum as enum ('listing_fee', 'featured_upgrade', 'renewal', 'subscription', 'advertising_fee');
  end if;
end $$;