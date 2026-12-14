-- Row Level Security for profile, user_capability, business_profile, county.

alter table county enable row level security;
alter table profile enable row level security;
alter table user_capability enable row level security;
alter table business_profile enable row level security;

-- Helper: resolve the current profile id from the Clerk-supplied auth.uid().
-- With the native Clerk-Supabase integration, auth.uid() returns the Clerk user id
-- cast to uuid form is not possible (Clerk ids are text). We match on clerk_user_id.
create or replace function current_profile_id()
returns uuid
language sql
stable
security definer
as $$
  select id from profile where clerk_user_id = auth.uid()::text limit 1;
$$;

-- county: public read (managed reference data).
create policy "public read county"
  on county for select
  using (true);

-- profile: users read/update only their own row; insert via service role (webhook).
create policy "user read own profile"
  on profile for select
  to authenticated
  using (clerk_user_id = auth.uid()::text);

create policy "user update own profile"
  on profile for update
  to authenticated
  using (clerk_user_id = auth.uid()::text)
  with check (clerk_user_id = auth.uid()::text);

-- user_capability: owner read/insert/delete only.
create policy "owner read capabilities"
  on user_capability for select
  to authenticated
  using (profile_id = current_profile_id());

create policy "owner insert capabilities"
  on user_capability for insert
  to authenticated
  with check (profile_id = current_profile_id());

create policy "owner delete capabilities"
  on user_capability for delete
  to authenticated
  using (profile_id = current_profile_id());

-- business_profile: owner read/insert/update only.
create policy "owner read business profile"
  on business_profile for select
  to authenticated
  using (profile_id = current_profile_id());

create policy "owner insert business profile"
  on business_profile for insert
  to authenticated
  with check (profile_id = current_profile_id());

create policy "owner update business profile"
  on business_profile for update
  to authenticated
  using (profile_id = current_profile_id())
  with check (profile_id = current_profile_id());