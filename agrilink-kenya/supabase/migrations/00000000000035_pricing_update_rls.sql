-- P8-013: pricing_config UPDATE RLS policy
-- Spec: §5.12.1 R10
-- Fix: F8.6

-- Drop existing policies if any
drop policy if exists "public read pricing config" on pricing_config;
drop policy if exists "admin update pricing config" on pricing_config;

-- Public can read pricing config (needed for fee display)
create policy "public read pricing config"
  on pricing_config for select
  to authenticated, anon
  using (true);

-- Only service-role (admin via server-side permission check) can update
create policy "admin update pricing config"
  on pricing_config for update
  to authenticated
  using (is_admin())
  with check (is_admin());