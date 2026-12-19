-- Migration 167: Fix payment status transition trigger — cast enum to text for comparison
-- Problem: Migration 159's trigger compares NEW.status (payment_status_enum) with
-- v_valid_transitions (text[]) using `= any()`. PostgreSQL has no `=` operator for
-- payment_status_enum = text, causing: operator does not exist: payment_status_enum = text
-- This error surfaced after migration 166 added 'refunded' to the enum (before that,
-- the function failed at compile time on the 'refunded' literal cast).
-- Fix: Cast NEW.status and OLD.status to text in the comparisons.
-- Reversible: Drop and recreate with the original (broken) version from migration 159.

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
    when 'UPDATE' then case OLD.status::text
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

  if NEW.status::text = OLD.status::text then
    return NEW;
  end if;

  if not (NEW.status::text = any(v_valid_transitions)) then
    raise exception 'Invalid payment status transition: % -> %',
      coalesce(OLD.status::text, 'null'), NEW.status::text;
  end if;

  return NEW;
end;
$$;