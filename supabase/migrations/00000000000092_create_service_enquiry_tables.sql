-- Migration 92: Create service_enquiry table with RLS
-- Design ref: design.md §2.14, §10.1
-- EARS ref: P6-R7

-- ============================================================================
-- service_enquiry
-- ============================================================================
create table service_enquiry (
  id uuid primary key default gen_random_uuid(),
  service_offering_id uuid not null references service_offering(id) on delete cascade,
  enquirer_profile_id uuid not null references profile(id) on delete cascade,
  message text not null,
  contact_method contact_method_enum not null default 'telephone',
  status text not null default 'pending' check (
    status in ('pending', 'responded', 'closed')
  ),
  provider_response text,
  responded_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_service_enquiry_offering
  on service_enquiry(service_offering_id);
create index idx_service_enquiry_enquirer
  on service_enquiry(enquirer_profile_id);
create index idx_service_enquiry_status
  on service_enquiry(status);

-- ============================================================================
-- Triggers
-- ============================================================================
create trigger trg_service_enquiry_updated_at
  before update on service_enquiry
  for each row execute function set_updated_at();

-- ============================================================================
-- RLS
-- ============================================================================
alter table service_enquiry enable row level security;

-- Enquirer can SELECT their own enquiries
create policy "service_enquiry_enquirer_select"
  on service_enquiry for select
  using (
    enquirer_profile_id = current_profile_id()
    or exists (
      select 1 from service_offering so
      where so.id = service_enquiry.service_offering_id
        and so.provider_profile_id = current_profile_id()
    )
    or is_admin()
  );

-- Any authenticated user can CREATE an enquiry (enquirer creates for their own)
create policy "service_enquiry_enquirer_insert"
  on service_enquiry for insert
  with check (
    enquirer_profile_id = current_profile_id()
  );

-- Provider can UPDATE (respond to enquiries on their offerings)
create policy "service_enquiry_provider_update"
  on service_enquiry for update
  using (
    exists (
      select 1 from service_offering so
      where so.id = service_enquiry.service_offering_id
        and so.provider_profile_id = current_profile_id()
    )
    or enquirer_profile_id = current_profile_id()
    or is_admin()
  )
  with check (true);