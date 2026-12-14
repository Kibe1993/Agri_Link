-- P8-001: report table for listing reports + RLS + enums
-- Spec: §5.12.1 R14, §5.18.1 R4
-- Fix: F8.1

create type report_status_enum as enum ('open', 'assigned', 'resolved', 'dismissed');

create type report_reason_enum as enum (
  'inaccurate_description',
  'prohibited_item',
  'spam_or_fraud',
  'inappropriate_content',
  'price_manipulation',
  'counterfeit_goods',
  'other'
);

create table if not exists report (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  reporter_profile_id uuid not null references profile(id) on delete cascade,
  reason report_reason_enum not null,
  description text not null check (char_length(description) <= 2000),
  status report_status_enum not null default 'open',
  assigned_to uuid references profile(id) on delete set null,
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  -- Prevent self-reporting
  constraint report_no_self_report check (reporter_profile_id <> (
    select seller_profile_id from listing where id = listing_id
  ))
);

create index idx_report_listing on report(listing_id);
create index idx_report_reporter on report(reporter_profile_id);
create index idx_report_status on report(status);
create index idx_report_created on report(created_at desc);

alter table report enable row level security;

create policy "reporter read own reports"
  on report for select
  to authenticated
  using (reporter_profile_id = current_profile_id() or is_admin());

create policy "authenticated insert own reports"
  on report for insert
  to authenticated
  with check (reporter_profile_id = current_profile_id());

create policy "admin update reports"
  on report for update
  to authenticated
  using (is_admin())
  with check (is_admin());

create policy "admin delete reports"
  on report for delete
  to authenticated
  using (is_admin());

create trigger trg_report_updated_at
  before update on report
  for each row execute function set_updated_at();