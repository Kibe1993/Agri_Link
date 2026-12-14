-- Buyer request, favorite, contact_event, listing_view tables.

create type buyer_request_status_enum as enum ('active', 'paused', 'fulfilled', 'expired', 'deleted');
create type contact_method_enum as enum ('telephone', 'whatsapp');

create table if not exists buyer_request (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profile(id) on delete cascade,
  category_id uuid not null references category(id) on delete restrict,
  title text not null,
  description text,
  quantity numeric(12,2),
  quantity_unit text,
  minimum_budget numeric(12,2),
  maximum_budget numeric(12,2),
  county_id uuid references county(id) on delete set null,
  locality text,
  status buyer_request_status_enum not null default 'active',
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_buyer_request_profile on buyer_request(profile_id);
create index idx_buyer_request_category on buyer_request(category_id);
create index idx_buyer_request_status on buyer_request(status, expires_at);
create index idx_buyer_request_county on buyer_request(county_id);

create table if not exists favorite (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profile(id) on delete cascade,
  listing_id uuid not null references listing(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (profile_id, listing_id)
);

create index idx_favorite_profile on favorite(profile_id);
create index idx_favorite_listing on favorite(listing_id);

create table if not exists contact_event (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  buyer_profile_id uuid references profile(id) on delete set null,
  contact_method contact_method_enum not null,
  visitor_identifier text not null,
  created_at timestamptz not null default now()
);

create index idx_contact_event_listing on contact_event(listing_id);
create index idx_contact_event_buyer on contact_event(buyer_profile_id);

create table if not exists listing_view (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listing(id) on delete cascade,
  viewer_profile_id uuid references profile(id) on delete set null,
  visitor_identifier text not null,
  created_at timestamptz not null default now()
);

create index idx_listing_view_listing on listing_view(listing_id);
create index idx_listing_view_visitor on listing_view(listing_id, visitor_identifier);

-- Triggers for updated_at
create trigger trg_buyer_request_updated_at
  before update on buyer_request
  for each row execute function set_updated_at();

-- RLS
alter table buyer_request enable row level security;
alter table favorite enable row level security;
alter table contact_event enable row level security;
alter table listing_view enable row level security;

-- Buyer requests: owner can do everything, public can read active + non-expired
create policy "owner manage buyer requests"
  on buyer_request for all
  to authenticated
  using (profile_id = current_profile_id())
  with check (profile_id = current_profile_id());

create policy "public read active buyer requests"
  on buyer_request for select
  using (status = 'active' and expires_at > now());

-- Favorites: owner can manage, no public read
create policy "owner manage favorites"
  on favorite for all
  to authenticated
  using (profile_id = current_profile_id())
  with check (profile_id = current_profile_id());

-- Contact events: server-side insert only, no public read
create policy "owner read contact events"
  on contact_event for select
  to authenticated
  using (
    exists (
      select 1 from listing
      where listing.id = contact_event.listing_id
      and listing.seller_profile_id = current_profile_id()
    )
  );

-- Listing views: server-side insert only
create policy "owner read listing views"
  on listing_view for select
  to authenticated
  using (
    exists (
      select 1 from listing
      where listing.id = listing_view.listing_id
      and listing.seller_profile_id = current_profile_id()
    )
  );