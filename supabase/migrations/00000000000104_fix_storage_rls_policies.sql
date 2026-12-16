-- Security: fix storage RLS policies that used auth.uid()::text (DB-7).
--
-- Root cause: The native Clerk-Supabase integration does not set auth.uid()
-- (migration 15 documented this for table RLS but storage policies were missed).
-- Additionally, the folder-ownership check compared the listing ID folder against
-- the user ID, which would never match even if auth.uid() worked.
--
-- Upload path pattern: {listing_id}/{random_uuid}.{ext}
-- The first folder is the listing ID, not the user ID.
--
-- Fix: Replace auth.uid()::text with current_profile_id() and check that the
-- folder corresponds to a listing owned by the current user.
--
-- Uploads use signed URLs (which bypass RLS for the actual upload) and the
-- service role for confirms/deletes, so these policies are defense-in-depth.

-- Drop broken write/update/delete policies.
drop policy if exists "authenticated write listing-images" on storage.objects;
drop policy if exists "authenticated write profile-images" on storage.objects;
drop policy if exists "owner update listing-images" on storage.objects;
drop policy if exists "owner delete listing-images" on storage.objects;
drop policy if exists "owner read business-assets" on storage.objects;
drop policy if exists "owner write business-assets" on storage.objects;
drop policy if exists "owner read verification-documents" on storage.objects;
drop policy if exists "owner write verification-documents" on storage.objects;

-- listing-images: authenticated user can write to folders for listings they own.
create policy "authenticated write listing-images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] in (
      select l.id::text from listing l
      where l.seller_profile_id = current_profile_id()
    )
  );

create policy "owner update listing-images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] in (
      select l.id::text from listing l
      where l.seller_profile_id = current_profile_id()
    )
  );

create policy "owner delete listing-images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] in (
      select l.id::text from listing l
      where l.seller_profile_id = current_profile_id()
    )
  );

-- profile-images: authenticated user can write to their own profile folder.
create policy "authenticated write profile-images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = current_profile_id()::text
  );

create policy "owner update profile-images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = current_profile_id()::text
  );

create policy "owner delete profile-images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = current_profile_id()::text
  );

-- business-assets: owner-only read/write via profile folder.
create policy "owner read business-assets"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'business-assets'
    and (storage.foldername(name))[1] = current_profile_id()::text
  );

create policy "owner write business-assets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'business-assets'
    and (storage.foldername(name))[1] = current_profile_id()::text
  );

-- verification-documents: owner-only read/write via profile folder.
create policy "owner read verification-documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = current_profile_id()::text
  );

create policy "owner write verification-documents"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = current_profile_id()::text
  );