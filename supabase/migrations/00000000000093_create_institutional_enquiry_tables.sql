-- Migration 93: Create institutional_enquiry table with RLS (Correction 9 — enquiry/referral, not application)
-- Design ref: design.md §2.15, §10.1 (Correction 9)
-- EARS ref: P7-R6, P7-R7
--
-- Correction 9: This is an enquiry/referral table, NOT an application table.
-- No loan application fields, no underwriting fields, no sensitive financial information.
-- Agrilink is discovery + referral only.

create table institutional_enquiry (
  id uuid primary key default gen_random_uuid(),
  institutional_offering_id uuid not null references institutional_offering(id) on delete cascade,
  enquirer_profile_id uuid not null references profile(id) on delete cascade,
  message text not null,
  contact_method contact_method_enum not null default 'telephone',
  status text not null default 'pending' check (
    status in ('pending', 'responded', 'closed')
  ),
  referred_at timestamptz,
  provider_response text,
  responded_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_institutional_enquiry_offering
  on institutional_enquiry(institutional_offering_id);
create index idx_institutional_enquiry_enquirer
  on institutional_enquiry(enquirer_profile_id);
create index idx_institutional_enquiry_status
  on institutional_enquiry(status);

create trigger trg_institutional_enquiry_updated_at
  before update on institutional_enquiry
  for each row execute function set_updated_at();

alter table institutional_enquiry enable row level security;

create policy "institutional_enquiry_enquirer_select"
  on institutional_enquiry for select
  using (
    enquirer_profile_id = current_profile_id()
    or exists (
      select 1 from institutional_offering io
      where io.id = institutional_enquiry.institutional_offering_id
        and (
          io.created_by = current_profile_id()
          or current_profile_is_org_member(io.organisation_id)
        )
    )
    or is_admin()
  );

create policy "institutional_enquiry_enquirer_insert"
  on institutional_enquiry for insert
  with check (
    enquirer_profile_id = current_profile_id()
  );

create policy "institutional_enquiry_provider_update"
  on institutional_enquiry for update
  using (
    exists (
      select 1 from institutional_offering io
      where io.id = institutional_enquiry.institutional_offering_id
        and (
          io.created_by = current_profile_id()
          or current_profile_is_org_member(io.organisation_id)
        )
    )
    or enquirer_profile_id = current_profile_id()
    or is_admin()
  )
  with check (true);