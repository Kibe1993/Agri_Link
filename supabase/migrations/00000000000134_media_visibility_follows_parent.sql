-- Migration 134: Media visibility follows parent entity publication state
-- Fixes: SEC-009 (listing_image), SEC-010 (entity_media), SEC-011 (institutional_offering_image),
--        SEC-012 (service_offering_image).
--
-- What: Replaces `using (true)` on public SELECT policies with a subquery check against
--       the parent entity's publication + moderation state. Adds owner-read policies
--       so sellers see their own draft/suspended media when authenticated.
-- Why:  `using (true)` exposed media for draft, suspended, rejected, or payment-pending
--       entities to any caller via PostgREST.
-- Affects: 4 media tables. Public SELECT behavior changes — draft/suspended media no
--          longer visible to anonymous callers. Owners see their own media via new policies.
-- Existing data: No data affected — policy metadata only.
-- Downtime: None. Policy swap is instantaneous.
-- Rollback: Re-apply `using (true)` from migrations 7/126/80/82.
-- Verify: anon SELECT on draft listing's entity_media → 0 rows;
--         authenticated owner SELECT → rows returned.
-- Risk: HIGHEST-IMPACT behavioral change. Public pages that displayed draft media
--       will stop loading it. Mitigation: owner-read policies ensure sellers see their
--       own media when logged in. Verify no public page reads draft media.

-- entity_media: replace public SELECT with parent-state filter
drop policy if exists "public read entity_media" on entity_media;
create policy "public read entity_media"
  on entity_media for select
  using (
    (entity_type = 'listing' and exists (
      select 1 from listing l
      where l.id = entity_id
        and l.status = 'active'
        and l.moderation_status = 'approved'
        and (l.expires_at is null or l.expires_at > now())
    ))
    or (entity_type = 'service_offering' and exists (
      select 1 from service_offering so
      where so.id = entity_id
        and so.status = 'active'
        and so.moderation_status = 'approved'
        and (so.expires_at is null or so.expires_at > now())
    ))
    or (entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io
      where io.id = entity_id
        and io.status = 'active'
        and io.moderation_status = 'approved'
        and (io.expires_at is null or io.expires_at > now())
    ))
  );

-- entity_media: owners can read their own media (any state)
create policy "owner read entity_media"
  on entity_media for select
  to authenticated
  using (
    (entity_type = 'listing' and exists (
      select 1 from listing l where l.id = entity_id and l.seller_profile_id = current_profile_id()
    ))
    or (entity_type = 'service_offering' and exists (
      select 1 from service_offering so where so.id = entity_id and so.provider_profile_id = current_profile_id()
    ))
    or (entity_type = 'institutional_offering' and exists (
      select 1 from institutional_offering io where io.id = entity_id and io.created_by = current_profile_id()
    ))
  );

-- listing_image: replace public SELECT with parent-state filter
drop policy if exists "public read listing images" on listing_image;
create policy "public read listing images"
  on listing_image for select
  using (
    exists (
      select 1 from listing l
      where l.id = listing_image.listing_id
        and l.status = 'active'
        and l.moderation_status = 'approved'
        and (l.expires_at is null or l.expires_at > now())
    )
  );

-- listing_image: owners can read their own images (any state)
create policy "owner read listing images"
  on listing_image for select
  to authenticated
  using (
    exists (
      select 1 from listing l
      where l.id = listing_image.listing_id
        and l.seller_profile_id = current_profile_id()
    )
  );

-- service_offering_image: replace public SELECT with parent-state filter
drop policy if exists "public read service offering images" on service_offering_image;
create policy "public read service offering images"
  on service_offering_image for select
  using (
    exists (
      select 1 from service_offering so
      where so.id = service_offering_image.service_offering_id
        and so.status = 'active'
        and so.moderation_status = 'approved'
        and (so.expires_at is null or so.expires_at > now())
    )
  );

-- service_offering_image: owners can read their own images (any state)
create policy "owner read service offering images"
  on service_offering_image for select
  to authenticated
  using (
    exists (
      select 1 from service_offering so
      where so.id = service_offering_image.service_offering_id
        and so.provider_profile_id = current_profile_id()
    )
  );

-- institutional_offering_image: replace public SELECT with parent-state filter
drop policy if exists "public read institutional offering images" on institutional_offering_image;
create policy "public read institutional offering images"
  on institutional_offering_image for select
  using (
    exists (
      select 1 from institutional_offering io
      where io.id = institutional_offering_image.institutional_offering_id
        and io.status = 'active'
        and io.moderation_status = 'approved'
        and (io.expires_at is null or io.expires_at > now())
    )
  );

-- institutional_offering_image: owners can read their own images (any state)
create policy "owner read institutional offering images"
  on institutional_offering_image for select
  to authenticated
  using (
    exists (
      select 1 from institutional_offering io
      where io.id = institutional_offering_image.institutional_offering_id
        and io.created_by = current_profile_id()
    )
  );