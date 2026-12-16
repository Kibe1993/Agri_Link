-- Migration 112: Create activity_label_enum type
-- Descriptive profile activities (optional, multi-select, no permissions granted)

do $$ begin
  if not exists (select 1 from pg_type where typname = 'activity_label_enum') then
    create type activity_label_enum as enum (
      'farmer_livestock_keeper',
      'produce_trader',
      'input_supplier',
      'equipment_dealer',
      'service_provider',
      'cooperative_sacco',
      'agricultural_institution',
      'other'
    );
  end if;
end $$;