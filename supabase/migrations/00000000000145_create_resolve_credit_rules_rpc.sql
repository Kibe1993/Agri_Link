-- Migration 145: Create resolve_credit_rules RPC (server-side, no deduction)
--
-- Per §5.2.3 R4: Credit rule resolution must be server-side, no frontend hardcoding.
-- Per §5.2.3 R5: No credit deduction during onboarding — RPC only returns rules.
--
-- The RPC takes a JSONB array of participation categories (activities) and returns
-- the applicable credit rules by joining bracket_token_rate with commercial_pricing_bracket.
-- It does NOT insert into credit_transaction, listing_credit, or any deduction table.
--
-- Security: security definer (bypasses RLS to read pricing tables), but EXECUTE is
-- revoked from anon and authenticated — callable only via the service-role client.

-- 1. Create the RPC function.
create or replace function public.resolve_credit_rules(
  p_participation_categories jsonb
)
returns table (
  bracket_id uuid,
  bracket_name text,
  activity text,
  token_rate numeric,
  currency text,
  is_applicable boolean
)
language sql
stable
security definer
as $$
  select
    cpb.id as bracket_id,
    cpb.display_name as bracket_name,
    btr.activity::text as activity,
    btr.token_rate::numeric as token_rate,
    btr.currency as currency,
    true as is_applicable
  from bracket_token_rate btr
  join commercial_pricing_bracket cpb on cpb.id = btr.bracket_id
  where btr.is_active = true
    and cpb.is_active = true
    and btr.activity::text = any (
      select jsonb_array_elements_text(p_participation_categories)
    );
$$;

-- 2. Revoke EXECUTE from anon and authenticated — service-role only.
revoke execute on function public.resolve_credit_rules(jsonb) from anon, authenticated;

-- 3. Grant EXECUTE to service_role only.
grant execute on function public.resolve_credit_rules(jsonb) to service_role;

-- 4. Document the function.
comment on function public.resolve_credit_rules(jsonb) is
  'Per §5.2.3 R4: Server-side credit rule resolution. Takes a JSONB array of participation categories and returns applicable bracket/token rates. Does NOT deduct credits (§5.2.3 R5). Callable only via service-role client (EXECUTE revoked from anon/authenticated).';