-- Migration 217: Replace bracket-specific credit packages with universal face-value packages
-- New model: 1 credit = KSh 10, sold at face value.
--   KSh 100  = 10 credits
--   KSh 500  = 50 credits
--   KSh 1000 = 100 credits
-- Universal wallet → packages are NOT bracket-specific.

-- Make bracket_id nullable on credit_package (universal packages have no bracket).
alter table credit_package
  alter column bracket_id drop not null;

-- Deactivate old bracket-specific packages.
update credit_package
  set is_active = false
  where bracket_id is not null;

-- Insert universal face-value packages (bracket_id = NULL).
insert into credit_package (bracket_id, credits, price, currency, display_name, is_active, sort_order)
values
  (null, 10,  100.00, 'KES', '10 Credits — KSh 100',  true, 1),
  (null, 50,  500.00, 'KES', '50 Credits — KSh 500',  true, 2),
  (null, 100, 1000.00, 'KES', '100 Credits — KSh 1,000', true, 3)
on conflict do nothing;

-- Update the credit_package RLS to allow public read of active universal packages.
-- The existing "public read active packages" policy (migration 148) already handles this.

comment on table credit_package is
  'Universal credit packages at face value (1 credit = KSh 10). bracket_id is NULL for universal packages. Old bracket-specific packages are deactivated.';

notify pgrst, 'reload schema';