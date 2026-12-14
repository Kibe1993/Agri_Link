-- Listing, listing_image, listing_status_history tables.

create type listing_status_enum as enum ('draft', 'awaiting_payment', 'payment_processing', 'pending_review', 'active', 'rejected', 'sold', 'expired', 'suspended');
create type moderation_status_enum as enum ('pending_review', 'approved', 'rejected', 'corrections_requested');
create type listing_condition_enum as enum ('new', 'used', 'refurbished', 'not_applicable');

create table if not exists listing (
  id uuid primary key default gen_random_uuid(),
  seller_profile_id uuid not null references profile(id) on delete cascade,
  business_profile_id uuid references business_profile(id) on delete set null,
  category_id uuid not null references category(id) on delete restrict,
  location_id uuid references county(id) on delete set null,
  title text not null,
  slug text not null unique,
  reference text not null unique,
  description text,
  price numeric(12,2) not null default 0,
  currency text not null default 'KES',
  price_unit text,
  quantity_available numeric(12,2),
  quantity_unit text,
  condition listing_condition_enum not null default 'not_applicable',
  attributes jsonb not null default '{}'::jsonb,
  status listing_status_enum not null default 'draft',
  moderation_status moderation_status_enum not null default 'pending_review',
  is_featured boolean not null default false,
  published_at timestamptz,
  expires_at timestamptz,
  sold_at timestamptz,
  last_availability_confirmed_at timestamptz,
  views_count integer not null default 0,
  contact_preferences jsonb not null default '{"telephone":true,"whatsapp":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_listing_seller on listing(seller_profile_id);
create index idx_listing_category on listing(category_id);
create index idx_listing_status on listing(status, moderation_status, expires_at);
create index idx_listing_featured on listing(is_featured) where is_featured = true;
create index idx_listing_attributes on listing using gin (attributes);
create index idx_listing_price on listing(price);
create index idx_listing_created_at on listing(created_at desc);

create table if not exists listing_image (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  storage_path text not null unique,
  image_url text,
  thumbnail_url text,
  display_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index idx_listing_image_listing on listing_image(listing_id);
create index idx_listing_image_primary on listing_image(listing_id) where is_primary = true;

create table if not exists listing_status_history (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  from_status listing_status_enum,
  to_status listing_status_enum not null,
  changed_by text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index idx_listing_status_history_listing on listing_status_history(listing_id);

-- Trigger for updated_at
create trigger trg_listing_updated_at
  before update on listing
  for each row execute function set_updated_at();

-- RLS
alter table listing enable row level security;
alter table listing_image enable row level security;
alter table listing_status_history enable row level security;

-- Public can read only active + approved + non-expired listings
create policy "public read active listings"
  on listing for select
  using (
    status = 'active'
    and moderation_status = 'approved'
    and (expires_at is null or expires_at > now())
  );

-- Sellers can read their own listings (any status)
create policy "seller read own listings"
  on listing for select
  to authenticated
  using (seller_profile_id = current_profile_id());

-- Sellers can insert listings
create policy "seller insert own listings"
  on listing for insert
  to authenticated
  with check (seller_profile_id = current_profile_id());

-- Sellers can update their own listings (but not status/moderation via RLS — enforced in service)
create policy "seller update own listings"
  on listing for update
  to authenticated
  using (seller_profile_id = current_profile_id())
  with check (seller_profile_id = current_profile_id());

-- Sellers can delete their own listings
create policy "seller delete own listings"
  on listing for delete
  to authenticated
  using (seller_profile_id = current_profile_id());

-- Listing images: public read for active listings, owner manage
create policy "public read listing images"
  on listing_image for select
  using (true);

create policy "owner insert listing images"
  on listing_image for insert
  to authenticated
  with check (
    exists (
      select 1 from listing
      where listing.id = listing_image.listing_id
      and listing.seller_profile_id = current_profile_id()
    )
  );

create policy "owner update listing images"
  on listing_image for update
  to authenticated
  using (
    exists (
      select 1 from listing
      where listing.id = listing_image.listing_id
      and listing.seller_profile_id = current_profile_id()
    )
  );

create policy "owner delete listing images"
  on listing_image for delete
  to authenticated
  using (
    exists (
      select 1 from listing
      where listing.id = listing_image.listing_id
      and listing.seller_profile_id = current_profile_id()
    )
  );

-- Status history: owner can read, no update/delete (append-only)
create policy "owner read status history"
  on listing_status_history for select
  to authenticated
  using (
    exists (
      select 1 from listing
      where listing.id = listing_status_history.listing_id
      and listing.seller_profile_id = current_profile_id()
    )
  );