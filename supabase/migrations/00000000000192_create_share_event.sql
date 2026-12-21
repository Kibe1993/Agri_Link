-- Migration 192: Create share_event table with RLS.
-- Service-role insert only; no public read. Offering owner read via service.

create table share_event (
  id                        uuid primary key default gen_random_uuid(),
  target_category           target_category_enum not null,
  listing_id                uuid references listing(id) on delete cascade,
  service_offering_id       uuid references service_offering(id) on delete cascade,
  institutional_offering_id uuid references institutional_offering(id) on delete cascade,
  actor_profile_id          uuid references profile(id) on delete set null,
  visitor_identifier        text,
  method                    share_method_enum not null,
  status                    share_status_enum not null default 'initiated',
  created_at                timestamptz not null default now(),
  constraint chk_share_target check (
    (target_category = 'listing'              and listing_id is not null and service_offering_id is null and institutional_offering_id is null)
    or (target_category = 'service_offering'   and listing_id is null and service_offering_id is not null and institutional_offering_id is null)
    or (target_category = 'institutional_offering' and listing_id is null and service_offering_id is null and institutional_offering_id is not null)
  ),
  constraint chk_share_actor check (actor_profile_id is not null or visitor_identifier is not null)
);

create index idx_share_event_listing on share_event(listing_id, created_at desc) where listing_id is not null;
create index idx_share_event_service on share_event(service_offering_id, created_at desc) where service_offering_id is not null;
create index idx_share_event_institution on share_event(institutional_offering_id, created_at desc) where institutional_offering_id is not null;

alter table share_event enable row level security;

create policy "service role insert share events" on share_event for insert with check (true);