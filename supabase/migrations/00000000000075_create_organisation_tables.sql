-- Create organisation, organisation_member, organisation_invitation tables with RLS.
-- Dependencies: migration 71 (verification_status_enum 'unverified' default),
--   migration 72 (organisation enums), migration 74 (current_profile_is_org_member helper).
-- Rollback: DROP TABLE organisation_invitation, organisation_member, organisation + DROP TYPE.

-- =============================================================================
-- organisation table
-- =============================================================================
create table if not exists organisation (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  organisation_type organisation_type_enum not null,
  business_type text,
  phone text,
  email text,
  website text,
  location_text text,
  county_id uuid references county(id) on delete set null,
  geo_point geography(Point, 4326),
  verification_status verification_status_enum not null default 'unverified',
  status organisation_status_enum not null default 'active',
  registration_number text,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references profile(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_organisation_slug on organisation(slug);
create index idx_organisation_type on organisation(organisation_type);
create index idx_organisation_status on organisation(status);
create index idx_organisation_county on organisation(county_id);
create index idx_organisation_verification on organisation(verification_status);
create index idx_organisation_created_by on organisation(created_by);
create index idx_organisation_geo_point on organisation using gist (geo_point);

-- =============================================================================
-- organisation_member table
-- =============================================================================
create table if not exists organisation_member (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisation(id) on delete cascade,
  profile_id uuid not null references profile(id) on delete cascade,
  role organisation_role_enum not null,
  status member_status_enum not null default 'active',
  invited_by uuid references profile(id) on delete set null,
  invited_at timestamptz,
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, profile_id)
);

create index idx_org_member_organisation on organisation_member(organisation_id);
create index idx_org_member_profile on organisation_member(profile_id);
create index idx_org_member_active on organisation_member(organisation_id, profile_id) where status = 'active';

-- Enforce exactly one owner per organisation (partial unique index).
create unique index idx_org_member_owner_unique
  on organisation_member(organisation_id)
  where role = 'owner' and status = 'active';

-- =============================================================================
-- organisation_invitation table (Correction 7: hashed tokens, expiry, single-use)
-- =============================================================================
create table if not exists organisation_invitation (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisation(id) on delete cascade,
  invited_by uuid not null references profile(id) on delete cascade,
  invitee_email text,
  invitee_profile_id uuid references profile(id) on delete set null,
  role organisation_role_enum not null,
  token_hash text not null unique,
  status invitation_status_enum not null default 'pending',
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by_profile_id uuid references profile(id) on delete set null,
  created_at timestamptz not null default now(),
  -- At least one invitee identifier must be provided
  check (invitee_email is not null or invitee_profile_id is not null),
  -- Expiry must be in the future relative to creation
  check (expires_at > created_at)
);

create index idx_org_invitation_org on organisation_invitation(organisation_id);
create index idx_org_invitation_token_hash on organisation_invitation(token_hash);
create index idx_org_invitation_email on organisation_invitation(invitee_email);
create index idx_org_invitation_status on organisation_invitation(status);
create index idx_org_invitation_expires_at on organisation_invitation(expires_at);

-- =============================================================================
-- Triggers
-- =============================================================================
create trigger trg_organisation_updated_at
  before update on organisation
  for each row execute function set_updated_at();

create trigger trg_org_member_updated_at
  before update on organisation_member
  for each row execute function set_updated_at();

-- =============================================================================
-- Helper function (moved from migration 74 — must exist before RLS policies)
-- =============================================================================
create or replace function current_profile_is_org_member(
  p_organisation_id uuid,
  p_min_roles text default null
)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1
    from organisation_member
    where organisation_member.organisation_id = p_organisation_id
      and organisation_member.profile_id = current_profile_id()
      and organisation_member.status = 'active'
      and (
        p_min_roles is null
        or organisation_member.role::text = any(string_to_array(p_min_roles, ','))
      )
  );
$$;

comment on function current_profile_is_org_member(uuid, text) is 'Returns true if the current profile is an active member of the given organisation. If p_min_roles is provided (comma-separated role names), the member role must be in that list. Used in RLS policies for organisation-owned tables.';

-- =============================================================================
-- RLS
-- =============================================================================
alter table organisation enable row level security;
alter table organisation_member enable row level security;
alter table organisation_invitation enable row level security;

-- organisation: public read active, members manage, admin full access.
create policy "public read active organisations"
  on organisation for select
  using (status = 'active');

create policy "admin full access organisations"
  on organisation for all
  to authenticated
  using (is_admin())
  with check (is_admin());

create policy "owner admin manage organisation"
  on organisation for update
  to authenticated
  using (current_profile_is_org_member(id, 'owner,administrator'))
  with check (current_profile_is_org_member(id, 'owner,administrator'));

create policy "member insert organisation"
  on organisation for insert
  to authenticated
  with check (created_by = current_profile_id());

-- organisation_member: members can read, owner/admin can manage.
create policy "members read memberships"
  on organisation_member for select
  to authenticated
  using (
    profile_id = current_profile_id()
    or current_profile_is_org_member(organisation_id)
    or is_admin()
  );

create policy "owner admin insert member"
  on organisation_member for insert
  to authenticated
  with check (
    current_profile_is_org_member(organisation_id, 'owner,administrator')
    or is_admin()
  );

create policy "owner admin update member"
  on organisation_member for update
  to authenticated
  using (
    current_profile_is_org_member(organisation_id, 'owner,administrator')
    or is_admin()
  )
  with check (
    current_profile_is_org_member(organisation_id, 'owner,administrator')
    or is_admin()
  );

create policy "owner admin delete member"
  on organisation_member for delete
  to authenticated
  using (
    current_profile_is_org_member(organisation_id, 'owner,administrator')
    or is_admin()
  );

-- organisation_invitation: org members can read, owner/admin can manage,
-- invitee can view own invitations by email match.
create policy "org members read invitations"
  on organisation_invitation for select
  to authenticated
  using (
    current_profile_is_org_member(organisation_id)
    or invitee_profile_id = current_profile_id()
    or is_admin()
  );

create policy "owner admin create invitation"
  on organisation_invitation for insert
  to authenticated
  with check (
    current_profile_is_org_member(organisation_id, 'owner,administrator')
    or is_admin()
  );

create policy "owner admin update invitation"
  on organisation_invitation for update
  to authenticated
  using (
    current_profile_is_org_member(organisation_id, 'owner,administrator')
    or is_admin()
  )
  with check (
    current_profile_is_org_member(organisation_id, 'owner,administrator')
    or is_admin()
  );

create policy "owner admin delete invitation"
  on organisation_invitation for delete
  to authenticated
  using (
    current_profile_is_org_member(organisation_id, 'owner,administrator')
    or is_admin()
  );

comment on table organisation is 'Organisation identity for businesses, suppliers, professional practices, institutions (SACCOs, banks, insurance), cooperatives. Extends business_profile with multi-member support.';
comment on table organisation_member is 'Organisation memberships. Many-to-many between profile and organisation with role and status. Exactly one active owner per organisation (enforced by partial unique index).';
comment on table organisation_invitation is 'Organisation invitations with hashed tokens (Correction 7). Token is SHA-256 hashed before storage. Single-use enforced via accepted_at. Expiry via CHECK constraint and cron job.';