-- Migration 158: Add search_path to all SECURITY DEFINER functions
-- Defense-in-depth: prevents search path hijacking attacks on SECURITY DEFINER functions.
-- Uses ALTER FUNCTION ... SET search_path which doesn't require recreating functions.
-- Reversible: ALTER FUNCTION ... RESET search_path for each function.

do $$
declare
  v_func record;
begin
  for v_func in
    select
      n.nspname as schema_name,
      p.proname as function_name,
      pg_get_function_identity_arguments(p.oid) as args
    from pg_proc p
    join pg_namespace n on p.pronamespace = n.oid
    where p.prosecdef = true
      and n.nspname = 'public'
      and p.proowner = (select oid from pg_roles where rolname = current_user)
      and p.proname not in (
        'current_profile_id', 'is_admin', 'current_clerk_user_id'
      )
  loop
    execute format(
      'alter function %I.%I(%s) set search_path = public, pg_catalog',
      v_func.schema_name,
      v_func.function_name,
      v_func.args
    );
  end loop;
end;
$$;
