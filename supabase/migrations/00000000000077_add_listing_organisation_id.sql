-- Add organisation_id and offering_family to listing (additive).
-- Dependencies: migration 73 (offering_family_enum), migration 75 (organisation table).
-- Backward compatible: existing listings get offering_family = 'physical_product'
-- and organisation_id = null.
-- Rollback: ALTER TABLE listing DROP COLUMN organisation_id, DROP COLUMN offering_family
--   + DROP POLICY for new org-member policies.

-- Add organisation_id (nullable — existing listings are individually owned)
alter table listing
  add column if not exists organisation_id uuid references organisation(id) on delete set null;

-- Add offering_family (NOT NULL with default — existing listings are physical_product)
alter table listing
  add column if not exists offering_family offering_family_enum not null default 'physical_product';

create index if not exists idx_listing_organisation on listing(organisation_id);
create index if not exists idx_listing_offering_family on listing(offering_family);

-- Additive RLS: organisation members can manage listings where organisation_id
-- matches their active membership. These are OR conditions — existing policies
-- (public read active, seller CRUD own) are preserved.

-- Organisation members can read org-owned listings (any status)
create policy "org member read org listings"
  on listing for select
  to authenticated
  using (
    organisation_id is not null
    and current_profile_is_org_member(organisation_id)
  );

-- Organisation members can insert listings for their organisation
create policy "org member insert org listings"
  on listing for insert
  to authenticated
  with check (
    organisation_id is not null
    and current_profile_is_org_member(organisation_id, 'owner,administrator,manager,listing_manager')
  );

-- Organisation members can update org-owned listings
create policy "org member update org listings"
  on listing for update
  to authenticated
  using (
    organisation_id is not null
    and current_profile_is_org_member(organisation_id, 'owner,administrator,manager,listing_manager')
  )
  with check (
    organisation_id is not null
    and current_profile_is_org_member(organisation_id, 'owner,administrator,manager,listing_manager')
  );

-- Organisation members can delete org-owned listings
create policy "org member delete org listings"
  on listing for delete
  to authenticated
  using (
    organisation_id is not null
    and current_profile_is_org_member(organisation_id, 'owner,administrator')
  );

comment on column listing.organisation_id is 'Optional organisation ownership. When set, the listing is managed by organisation members. When null, the listing is individually owned by seller_profile_id (backward compatible).';
comment on column listing.offering_family is 'Offering family classification. Defaults to physical_product for existing listings. Used to route cross-market discovery queries.';