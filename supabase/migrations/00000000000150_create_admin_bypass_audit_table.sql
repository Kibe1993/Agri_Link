-- Migration 150: Create admin_bypass_audit table
-- Audit trail for admin credit/publication bypasses. Narrowly scoped, fully auditable.
-- When an admin publishes a listing without credit deduction, a record is inserted here.

create table if not exists admin_bypass_audit (
  id uuid primary key default gen_random_uuid(),
  admin_profile_id uuid not null references profile(id) on delete restrict,
  listing_id uuid not null references listing(id) on delete cascade,
  bypass_type text not null check (bypass_type in ('credit_bypass', 'publication_bypass', 'credit_and_publication_bypass')),
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_bypass_audit_admin on admin_bypass_audit(admin_profile_id);
create index if not exists idx_admin_bypass_audit_listing on admin_bypass_audit(listing_id);
create index if not exists idx_admin_bypass_audit_created on admin_bypass_audit(created_at desc);

-- RLS: admin-only. No public or authenticated access.
alter table admin_bypass_audit enable row level security;

drop policy if exists "admin read admin bypass audit" on admin_bypass_audit;
create policy "admin read admin bypass audit"
  on admin_bypass_audit for select
  to authenticated
  using (is_admin());

drop policy if exists "admin insert admin bypass audit" on admin_bypass_audit;
create policy "admin insert admin bypass audit"
  on admin_bypass_audit for insert
  to authenticated
  with check (is_admin());

comment on table admin_bypass_audit is
  'Audit trail for admin credit/publication bypasses. Admin-only access. Every bypass is recorded with admin identity, listing, type, and reason.';