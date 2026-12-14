-- D0-001: ui_backend_alignment table for UI/backend alignment audit
-- Spec: §5.1.1 R1 (full functional inventory), §6.9 (alignment record constraints)
-- Fix: F-AUDIT-1

create type ui_control_type_enum as enum (
  'button',
  'form',
  'filter',
  'search_field',
  'sort_control',
  'pagination',
  'dashboard_statistic',
  'admin_action',
  'link'
);

create type ui_alignment_status_enum as enum (
  'fully_functional',
  'visually_present_non_functional',
  'functional_no_ui',
  'backend_no_ui',
  'decorative'
);

create table if not exists ui_backend_alignment (
  id uuid primary key default gen_random_uuid(),
  control_identifier text not null,
  control_type ui_control_type_enum not null,
  alignment_status ui_alignment_status_enum not null,
  backend_operation text,
  evidence text not null,
  remediation_action text,
  audit_run_id uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create index idx_ui_alignment_run on ui_backend_alignment(audit_run_id);
create index idx_ui_alignment_status on ui_backend_alignment(alignment_status);

alter table ui_backend_alignment enable row level security;

create policy "admin read ui_backend_alignment"
  on ui_backend_alignment for select
  to authenticated
  using (is_admin());

create policy "service_role manage ui_backend_alignment"
  on ui_backend_alignment for all
  using (auth.role() = 'service_role');