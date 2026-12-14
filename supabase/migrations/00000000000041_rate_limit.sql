CREATE TABLE IF NOT EXISTS rate_limit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier text NOT NULL,
  endpoint text NOT NULL,
  window_start timestamptz NOT NULL DEFAULT now(),
  count integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (identifier, endpoint, window_start)
);

ALTER TABLE rate_limit ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rate_limit_service_role_only" ON rate_limit
  FOR ALL USING (auth.role() = 'service_role');

CREATE OR REPLACE FUNCTION check_rate_limit(
  p_identifier text,
  p_endpoint text,
  p_max integer,
  p_window_minutes integer
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_window_start timestamptz;
  v_count integer;
  v_allowed boolean;
  v_remaining integer;
  v_retry_after integer;
BEGIN
  v_window_start := date_trunc('minute', now())
    - (extract(minute from now())::integer % p_window_minutes) * interval '1 minute';

  SELECT count INTO v_count
  FROM rate_limit
  WHERE identifier = p_identifier
    AND endpoint = p_endpoint
    AND window_start = v_window_start;

  IF v_count IS NULL THEN
    INSERT INTO rate_limit (identifier, endpoint, window_start, count)
    VALUES (p_identifier, p_endpoint, v_window_start, 1);
    v_count := 1;
  ELSIF v_count < p_max THEN
    UPDATE rate_limit
    SET count = count + 1
    WHERE identifier = p_identifier
      AND endpoint = p_endpoint
      AND window_start = v_window_start;
    v_count := v_count + 1;
  END IF;

  v_allowed := v_count <= p_max;
  v_remaining := GREATEST(p_max - v_count, 0);
  v_retry_after := CASE WHEN v_allowed THEN NULL ELSE p_window_minutes END;

  RETURN jsonb_build_object(
    'allowed', v_allowed,
    'remaining', v_remaining,
    'retry_after', v_retry_after
  );
END;
$$;