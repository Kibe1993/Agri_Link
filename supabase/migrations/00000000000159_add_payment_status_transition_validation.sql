-- Migration 159: Add payment status transition validation
-- Problem: No state machine for payment status; status can flip-flop.
-- Fix: Add a trigger that validates payment status transitions.
-- Valid transitions:
--   null → initiated
--   initiated → pending
--   initiated → failed
--   pending → successful
--   pending → failed
--   pending → cancelled
--   successful → reversed
--   successful → refunded
--   failed → pending (retry)
--   failed → cancelled
-- Reversible: Drop the trigger and function.

create or replace function validate_payment_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_valid_transitions text[];
begin
  v_valid_transitions := case TG_OP
    when 'INSERT' then array['initiated']
    when 'UPDATE' then case OLD.status
      when 'initiated' then array['pending', 'failed', 'cancelled']
      when 'pending' then array['successful', 'failed', 'cancelled']
      when 'successful' then array['reversed', 'refunded']
      when 'failed' then array['pending', 'cancelled']
      when 'cancelled' then array['pending']
      when 'reversed' then array[]::text[]
      when 'refunded' then array[]::text[]
      else array[]::text[]
    end
    else array[]::text[]
  end;

  if NEW.status = OLD.status then
    return NEW;
  end if;

  if not (NEW.status = any(v_valid_transitions)) then
    raise exception 'Invalid payment status transition: % -> %',
      coalesce(OLD.status, 'null'), NEW.status;
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_validate_payment_status on payment;
create trigger trg_validate_payment_status
  before insert or update of status on payment
  for each row
  execute function validate_payment_status_transition();

comment on function validate_payment_status_transition() is
  'Validates payment status transitions. Prevents invalid flip-flopping (e.g., successful -> pending).';