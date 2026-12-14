-- D6-002: apply_behavioural_decay RPC
-- §5.7.1 R3 (temporal decay), R2 (explicit doesn't decay), R8 (retention purge)

create or replace function apply_behavioural_decay(
  p_half_life_days int default 30,
  p_retention_days int default 180
) returns int language plpgsql as $$
declare
  v_updated int;
  v_purged int;
begin
  -- Decay inferred events (is_explicit = false)
  update behavioural_event
  set decayed_weight = power(0.5, extract(epoch from (now() - created_at)) / (p_half_life_days * 86400.0))
  where is_explicit = false
    and created_at > now() - (p_retention_days || ' days')::interval;

  get diagnostics v_updated = row_count;

  -- Explicit events keep decayed_weight = 1.0 (no decay)
  update behavioural_event
  set decayed_weight = 1.0
  where is_explicit = true;

  -- Purge events older than retention period
  delete from behavioural_event
  where created_at < now() - (p_retention_days || ' days')::interval;

  get diagnostics v_purged = row_count;

  return v_updated + v_purged;
end;
$$;