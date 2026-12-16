-- Migration 114: Create commercial bracket + posting activity enums

do $$ begin
  if not exists (select 1 from pg_type where typname = 'commercial_bracket_enum') then
    create type commercial_bracket_enum as enum (
      'farmer_producer',
      'supplier_dealer',
      'service_provider',
      'institution_financial'
    );
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_type where typname = 'posting_activity_enum') then
    create type posting_activity_enum as enum (
      'sell_produce',
      'sell_livestock',
      'advertise_inputs',
      'advertise_equipment',
      'offer_service',
      'publish_institutional_offering',
      'start_discussion',
      'other'
    );
  end if;
end $$;