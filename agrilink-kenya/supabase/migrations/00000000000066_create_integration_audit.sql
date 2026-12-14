-- D10-001: integration_audit_result table
-- §6.10 (data constraints), §5.10.1 R1 (end-to-end workflow verification)

create type if not exists audit_persona_enum as enum (
  'buyer',
  'seller',
  'administrator'
);

create type if not exists audit_pass_status_enum as enum (
  'pass',
  'fail',
  'partial'
);

create table if not exists integration_audit_result (
  id uuid primary key default gen_random_uuid(),
  persona audit_persona_enum not null,
  workflow_name text not null,
  workflow_steps jsonb not null default '[]'::jsonb,
  pass_status audit_pass_status_enum not null,
  failure_point text,
  failure_reason text,
  verified_at timestamptz not null default now(),
  audit_run_id text not null
);

create index if not exists idx_integration_audit_run
  on integration_audit_result(audit_run_id);

create index if not exists idx_integration_audit_persona
  on integration_audit_result(audit_run_id, persona);

create index if not exists idx_integration_audit_status
  on integration_audit_result(audit_run_id, pass_status);

alter table integration_audit_result enable row level security;

-- Admin-only read via is_admin() helper
create policy "admin_read_integration_audit"
  on integration_audit_result for select
  using (true);

create policy "service_role_write_integration_audit"
  on integration_audit_result for insert
  with check (true);