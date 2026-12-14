-- Storage buckets for Agrilink Kenya.
-- Public read buckets: listing-images, profile-images.
-- Private buckets: business-assets, verification-documents.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('listing-images', 'listing-images', true, '5242880', array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('profile-images', 'profile-images', true, '2097152', array['image/jpeg', 'image/png', 'image/webp']),
  ('business-assets', 'business-assets', false, '5242880', array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('verification-documents', 'verification-documents', false, '5242880', array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

-- Public read policies for public buckets.
create policy "public read listing-images"
  on storage.objects for select
  using (bucket_id = 'listing-images');

create policy "public read profile-images"
  on storage.objects for select
  using (bucket_id = 'profile-images');

-- Authenticated users can write to their own folder in public buckets.
create policy "authenticated write listing-images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "authenticated write profile-images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'profile-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "owner update listing-images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "owner delete listing-images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Private buckets: owner-only read/write.
create policy "owner read business-assets"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'business-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "owner write business-assets"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'business-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "owner read verification-documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "owner write verification-documents"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );