-- Migration 80: Create service_offering, service_offering_image, service_offering_status_history tables with RLS
-- Dependencies: migration 75 (organisation FK, current_profile_is_org_member helper),
--   migration 79 (service_pricing_model_enum, offering_status_enum)
-- Corrections: 3 (nullable provider_profile_id + has_owner CHECK), 10 (price CHECK constraints)

-- =============================================================================
-- service_offering table
-- =============================================================================

create table service_offering (
  id uuid primary key default gen_random_uuid(),
  provider_profile_id uuid references profile(id) on delete set null,
  organisation_id uuid references organisation(id) on delete set null,
  category_id uuid not null references category(id) on delete restrict,
  location_id uuid references county(id) on delete set null,
  geo_point geography(Point, 4326),
  title text not null,
  slug text not null unique,
  reference text not null unique,
  description text,
  pricing_model service_pricing_model_enum not null,
  price numeric(12,2),
  price_unit text,
  coverage_areas jsonb not null default '[]'::jsonb,
  availability jsonb not null default '{}'::jsonb,
  attributes jsonb not null default '{}'::jsonb,
  status offering_status_enum not null default 'draft',
  moderation_status moderation_status_enum not null default 'pending_review',
  is_featured boolean not null default false,
  contact_preferences jsonb not null default '{"telephone":true,"whatsapp":true}'::jsonb,
  published_at timestamptz,
  expires_at timestamptz,
  views_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Correction 3: at least one owner must exist
  constraint chk_service_offering_has_owner
    check (organisation_id is not null or provider_profile_id is not null),

  -- Correction 10: price required when pricing_model != 'quote_required'
  constraint chk_service_offering_price_required
    check (pricing_model = 'quote_required' or price is not null),

  -- Correction 10: price must be non-negative when set
  constraint chk_service_offering_price_nonneg
    check (price is null or price >= 0)
);

create index idx_service_offering_provider on service_offering(provider_profile_id);
create index idx_service_offering_organisation on service_offering(organisation_id);
create index idx_service_offering_category on service_offering(category_id);
create index idx_service_offering_status on service_offering(status, moderation_status, expires_at);
create index idx_service_offering_featured on service_offering(is_featured) where is_featured = true;
create index idx_service_offering_attributes on service_offering using gin (attributes);
create index idx_service_offering_price on service_offering(price);
create index idx_service_offering_pricing_model on service_offering(pricing_model);
create index idx_service_offering_geo on service_offering using gist (geo_point);
create index idx_service_offering_created_at on service_offering(created_at desc);

-- =============================================================================
-- service_offering_image table (mirrors listing_image)
-- =============================================================================

create table service_offering_image (
  id uuid primary key default gen_random_uuid(),
  service_offering_id uuid not null references service_offering(id) on delete cascade,
  storage_path text not null unique,
  image_url text,
  thumbnail_url text,
  display_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_service_offering_image_offering on service_offering_image(service_offering_id);
create index idx_service_offering_image_primary on service_offering_image(service_offering_id) where is_primary = true;

-- =============================================================================
-- service_offering_status_history table (mirrors listing_status_history)
-- =============================================================================

create table service_offering_status_history (
  id uuid primary key default gen_random_uuid(),
  service_offering_id uuid not null references service_offering(id) on delete cascade,
  from_status offering_status_enum,
  to_status offering_status_enum not null,
  changed_by text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index idx_service_offering_status_history on service_offering_status_history(service_offering_id);

-- =============================================================================
-- Triggers
-- =============================================================================

create trigger trg_service_offering_updated_at
  before update on service_offering
  for each row execute function set_updated_at();

-- =============================================================================
-- RLS
-- =============================================================================

alter table service_offering enable row level security;
alter table service_offering_image enable row level security;
alter table service_offering_status_history enable row level security;

-- Public can read active + approved + non-expired offerings
create policy "public read active service offerings"
  on service_offering for select
  using (
    status = 'active'
    and moderation_status = 'approved'
    and (expires_at is null or expires_at > now())
  );

-- Provider can read own offerings (any status)
create policy "provider read own service offerings"
  on service_offering for select
  to authenticated
  using (provider_profile_id = current_profile_id());

-- Org members can read offerings for their organisation
create policy "org member read service offerings"
  on service_offering for select
  to authenticated
  using (current_profile_is_org_member(organisation_id));

-- Provider or org member can insert
create policy "provider insert service offering"
  on service_offering for insert
  to authenticated
  with check (
    provider_profile_id = current_profile_id()
    or current_profile_is_org_member(organisation_id)
  );

-- Provider or org member can update
create policy "provider update service offering"
  on service_offering for update
  to authenticated
  using (
    provider_profile_id = current_profile_id()
    or current_profile_is_org_member(organisation_id)
  )
  with check (
    provider_profile_id = current_profile_id()
    or current_profile_is_org_member(organisation_id)
  );

-- Provider or org member can delete
create policy "provider delete service offering"
  on service_offering for delete
  to authenticated
  using (
    provider_profile_id = current_profile_id()
    or current_profile_is_org_member(organisation_id)
  );

-- Admin full access
create policy "admin all service offering"
  on service_offering for all
  to authenticated
  using (is_admin())
  with check (is_admin());

-- Service offering images: public read, owner manage
create policy "public read service offering images"
  on service_offering_image for select
  using (true);

create policy "owner insert service offering images"
  on service_offering_image for insert
  to authenticated
  with check (
    exists (
      select 1 from service_offering
      where service_offering.id = service_offering_image.service_offering_id
      and (
        service_offering.provider_profile_id = current_profile_id()
        or current_profile_is_org_member(service_offering.organisation_id)
      )
    )
  );

create policy "owner update service offering images"
  on service_offering_image for update
  to authenticated
  using (
    exists (
      select 1 from service_offering
      where service_offering.id = service_offering_image.service_offering_id
      and (
        service_offering.provider_profile_id = current_profile_id()
        or current_profile_is_org_member(service_offering.organisation_id)
      )
    )
  );

create policy "owner delete service offering images"
  on service_offering_image for delete
  to authenticated
  using (
    exists (
      select 1 from service_offering
      where service_offering.id = service_offering_image.service_offering_id
      and (
        service_offering.provider_profile_id = current_profile_id()
        or current_profile_is_org_member(service_offering.organisation_id)
      )
    )
  );

-- Status history: owner can read, append-only (no update/delete)
create policy "owner read service offering status history"
  on service_offering_status_history for select
  to authenticated
  using (
    exists (
      select 1 from service_offering
      where service_offering.id = service_offering_status_history.service_offering_id
      and (
        service_offering.provider_profile_id = current_profile_id()
        or current_profile_is_org_member(service_offering.organisation_id)
      )
    )
    or is_admin()
  );

comment on table service_offering is 'Professional service offerings (veterinary, agronomy, farm management, etc.). Provider-owned or organisation-owned. Correction 3: provider_profile_id nullable with has_owner CHECK. Correction 10: price CHECK constraints.';