-- Migration 219: Fix rate limit RPC race condition
-- Fixes: D11 — SELECT-then-INSERT race with no exception handling.
-- Replaces with atomic INSERT ON CONFLICT DO UPDATE (single statement, no race).

create or replace function check_rate_limit(
  p_identifier text,
  p_endpoint text,
  p_max integer,
  p_window_minutes integer
) returns jsonb
language plpgsql
security definer
as $$
declare
  v_window_start timestamptz;
  v_count integer;
  v_allowed boolean;
  v_remaining integer;
  v_retry_after integer;
begin
  v_window_start := date_trunc('minute', now())
    - (extract(minute from now())::integer % p_window_minutes) * interval '1 minute';

  -- Atomic upsert: insert if not exists, increment count if exists.
  -- This eliminates the SELECT-then-INSERT race condition.
  insert into rate_limit (identifier, endpoint, window_start, count)
  values (p_identifier, p_endpoint, v_window_start, 1)
  on conflict (identifier, endpoint, window_start)
  do update set count = rate_limit.count + 1
  returning count into v_count;

  v_allowed := v_count <= p_max;
  v_remaining := greatest(p_max - v_count, 0);
  v_retry_after := case when v_allowed then null else p_window_minutes end;

  return jsonb_build_object(
    'allowed', v_allowed,
    'remaining', v_remaining,
    'retry_after', v_retry_after
  );
end;
$$;

-- Note: if the count exceeds p_max, the row is still incremented (we can't
-- prevent the increment in the ON CONFLICT clause without a WHERE condition).
-- But the 'allowed' flag correctly returns false, so the caller rejects the request.
-- The over-count is harmless — it just means the rate_limit row has a higher count
-- than strictly necessary, which doesn't affect correctness.

notify pgrst, 'reload schema';