-- Profile, capability, business profile, and county tables.
-- Uses Clerk user ID as external identity reference (not email).

create type account_type_enum as enum ('individual', 'business', 'service_provider');
create type capability_enum as enum ('buyer', 'individual_seller', 'business_seller', 'service_provider');
create type verification_status_enum as enum ('pending', 'verified', 'rejected');

create table if not exists county (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists profile (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text not null unique,
  full_name text,
  phone_number text,
  email text,
  profile_image_url text,
  county_id uuid references county(id) on delete set null,
  locality text,
  account_type account_type_enum not null default 'individual',
  is_active boolean not null default true,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_profile_clerk_user_id on profile(clerk_user_id);
create index idx_profile_county_id on profile(county_id);

create table if not exists user_capability (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profile(id) on delete cascade,
  capability capability_enum not null,
  created_at timestamptz not null default now(),
  unique (profile_id, capability)
);

create index idx_user_capability_profile_id on user_capability(profile_id);

create table if not exists business_profile (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references profile(id) on delete cascade,
  business_name text not null,
  business_description text,
  business_logo_url text,
  business_phone text,
  business_email text,
  business_location text,
  business_type text,
  verification_status verification_status_enum not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_business_profile_profile_id on business_profile(profile_id);

-- updated_at trigger
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_profile_updated_at
  before update on profile
  for each row execute function set_updated_at();

create trigger trg_business_profile_updated_at
  before update on business_profile
  for each row execute function set_updated_at();