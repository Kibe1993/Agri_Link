-- Migration 82: Create institutional_offering, institutional_offering_image, institutional_offering_status_history tables with RLS
-- Dependencies: migration 75 (organisation FK, current_profile_is_org_member helper),
--   migration 79 (offering_status_enum), migration 81 (institutional_offering_type_enum, application_method_enum)
-- Corrections: 2 (nullable created_by + ON DELETE SET NULL), 9 (no in_app_application), 10 (financial range CHECKs)

-- =============================================================================
-- institutional_offering table
-- =============================================================================

create table institutional_offering (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisation(id) on delete cascade,
  created_by uuid references profile(id) on delete set null,
  category_id uuid not null references category(id) on delete restrict,
  location_id uuid references county(id) on delete set null,
  title text not null,
  slug text not null unique,
  reference text not null unique,
  description text,
  offering_type institutional_offering_type_enum not null,
  eligibility_criteria jsonb not null default '[]'::jsonb,
  intended_beneficiaries text[] not null default '{}',
  geographic_availability jsonb not null default '[]'::jsonb,
  application_requirements jsonb not null default '[]'::jsonb,
  interest_rate_min numeric(5,2),
  interest_rate_max numeric(5,2),
  loan_amount_min numeric(12,2),
  loan_amount_max numeric(12,2),
  repayment_term_min_months integer,
  repayment_term_max_months integer,
  repayment_info text,
  insurance_coverage jsonb,
  fees jsonb,
  terms_and_conditions text,
  application_method application_method_enum not null default 'external_redirect',
  external_application_url text,
  contact_instructions text,
  enquiry_method contact_method_enum,
  contact_phone text,
  contact_email text,
  attributes jsonb not null default '{}'::jsonb,
  status offering_status_enum not null default 'draft',
  moderation_status moderation_status_enum not null default 'pending_review',
  is_featured boolean not null default false,
  published_at timestamptz,
  expires_at timestamptz,
  views_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Correction 10: loan amount range validity
  constraint chk_inst_offering_loan_amount_range
    check (
      (loan_amount_min is null or loan_amount_min >= 0)
      and (loan_amount_max is null or loan_amount_max >= 0)
      and (loan_amount_min is null or loan_amount_max is null or loan_amount_max >= loan_amount_min)
    ),

  -- Correction 10: interest rate range validity
  constraint chk_inst_offering_interest_rate_range
    check (
      (interest_rate_min is null or interest_rate_min >= 0)
      and (interest_rate_max is null or interest_rate_max >= 0)
      and (interest_rate_min is null or interest_rate_max is null or interest_rate_max >= interest_rate_min)
    ),

  -- Correction 10: repayment term range validity
  constraint chk_inst_offering_repayment_term_range
    check (
      (repayment_term_min_months is null or repayment_term_min_months >= 0)
      and (repayment_term_max_months is null or repayment_term_max_months >= 0)
      and (repayment_term_min_months is null or repayment_term_max_months is null or repayment_term_max_months >= repayment_term_min_months)
    )
);

create index idx_inst_offering_organisation on institutional_offering(organisation_id);
create index idx_inst_offering_category on institutional_offering(category_id);
create index idx_inst_offering_type on institutional_offering(offering_type);
create index idx_inst_offering_status on institutional_offering(status, moderation_status, expires_at);
create index idx_inst_offering_featured on institutional_offering(is_featured) where is_featured = true;
create index idx_inst_offering_attributes on institutional_offering using gin (attributes);
create index idx_inst_offering_created_at on institutional_offering(created_at desc);

-- =============================================================================
-- institutional_offering_image table
-- =============================================================================

create table institutional_offering_image (
  id uuid primary key default gen_random_uuid(),
  institutional_offering_id uuid not null references institutional_offering(id) on delete cascade,
  storage_path text not null unique,
  image_url text,
  thumbnail_url text,
  display_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_inst_offering_image_offering on institutional_offering_image(institutional_offering_id);
create index idx_inst_offering_image_primary on institutional_offering_image(institutional_offering_id) where is_primary = true;

-- =============================================================================
-- institutional_offering_status_history table
-- =============================================================================

create table institutional_offering_status_history (
  id uuid primary key default gen_random_uuid(),
  institutional_offering_id uuid not null references institutional_offering(id) on delete cascade,
  from_status offering_status_enum,
  to_status offering_status_enum not null,
  changed_by text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index idx_inst_offering_status_history on institutional_offering_status_history(institutional_offering_id);

-- =============================================================================
-- Triggers
-- =============================================================================

create trigger trg_institutional_offering_updated_at
  before update on institutional_offering
  for each row execute function set_updated_at();

-- =============================================================================
-- RLS
-- =============================================================================

alter table institutional_offering enable row level security;
alter table institutional_offering_image enable row level security;
alter table institutional_offering_status_history enable row level security;

-- Public can read active + approved + non-expired offerings
create policy "public read active institutional offerings"
  on institutional_offering for select
  using (
    status = 'active'
    and moderation_status = 'approved'
    and (expires_at is null or expires_at > now())
  );

-- Org members with authorised_representative+ role can manage
create policy "org member read institutional offerings"
  on institutional_offering for select
  to authenticated
  using (
    current_profile_is_org_member(organisation_id, 'authorised_representative,listing_manager,manager,administrator,owner')
  );

create policy "org member insert institutional offering"
  on institutional_offering for insert
  to authenticated
  with check (
    current_profile_is_org_member(organisation_id, 'authorised_representative,listing_manager,manager,administrator,owner')
  );

create policy "org member update institutional offering"
  on institutional_offering for update
  to authenticated
  using (
    current_profile_is_org_member(organisation_id, 'authorised_representative,listing_manager,manager,administrator,owner')
  )
  with check (
    current_profile_is_org_member(organisation_id, 'authorised_representative,listing_manager,manager,administrator,owner')
  );

create policy "org member delete institutional offering"
  on institutional_offering for delete
  to authenticated
  using (
    current_profile_is_org_member(organisation_id, 'authorised_representative,listing_manager,manager,administrator,owner')
  );

-- Admin full access
create policy "admin all institutional offering"
  on institutional_offering for all
  to authenticated
  using (is_admin())
  with check (is_admin());

-- Institutional offering images: public read, org member manage
create policy "public read institutional offering images"
  on institutional_offering_image for select
  using (true);

create policy "org member insert institutional offering images"
  on institutional_offering_image for insert
  to authenticated
  with check (
    exists (
      select 1 from institutional_offering
      where institutional_offering.id = institutional_offering_image.institutional_offering_id
      and current_profile_is_org_member(institutional_offering.organisation_id, 'authorised_representative,listing_manager,manager,administrator,owner')
    )
  );

create policy "org member update institutional offering images"
  on institutional_offering_image for update
  to authenticated
  using (
    exists (
      select 1 from institutional_offering
      where institutional_offering.id = institutional_offering_image.institutional_offering_id
      and current_profile_is_org_member(institutional_offering.organisation_id, 'authorised_representative,listing_manager,manager,administrator,owner')
    )
  );

create policy "org member delete institutional offering images"
  on institutional_offering_image for delete
  to authenticated
  using (
    exists (
      select 1 from institutional_offering
      where institutional_offering.id = institutional_offering_image.institutional_offering_id
      and current_profile_is_org_member(institutional_offering.organisation_id, 'authorised_representative,listing_manager,manager,administrator,owner')
    )
  );

-- Status history: org member can read, append-only
create policy "org member read institutional offering status history"
  on institutional_offering_status_history for select
  to authenticated
  using (
    exists (
      select 1 from institutional_offering
      where institutional_offering.id = institutional_offering_status_history.institutional_offering_id
      and current_profile_is_org_member(institutional_offering.organisation_id)
    )
    or is_admin()
  );

comment on table institutional_offering is 'Institutional financial offerings (loans, insurance, savings, cooperatives, grants). Organisation-owned only. Correction 2: created_by nullable. Correction 9: no in_app_application. Correction 10: financial range CHECKs. Discovery/referral only — no loan applications or underwriting.';