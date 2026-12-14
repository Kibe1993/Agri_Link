-- Audit log table (immutable).

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_clerk_user_id text not null,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_log_admin on audit_log(admin_clerk_user_id);
create index idx_audit_log_entity on audit_log(entity_type, entity_id);
create index idx_audit_log_created on audit_log(created_at desc);

-- RLS: no UPDATE or DELETE grants (immutability)
alter table audit_log enable row level security;

-- SELECT only for admin (checked via Clerk metadata, enforced in service)
-- In practice, reads go through the service-role client with server-side admin verification.
-- This policy allows authenticated users to read; the service layer enforces admin-only access.
create policy "admin read audit log"
  on audit_log for select
  to authenticated
  using (true);

-- No UPDATE or DELETE policies = no UPDATE or DELETE allowed through RLS.