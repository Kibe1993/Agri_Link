-- Notifications table for in-app notifications.
create table if not exists public.notification (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profile(id) on delete cascade,
  title text not null,
  message text not null,
  notification_type text not null,
  related_entity_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notification_profile_id_created_at_idx
  on public.notification (profile_id, created_at desc);

create index if not exists notification_profile_unread_idx
  on public.notification (profile_id) where is_read = false;

alter table public.notification enable row level security;

create policy "profile read own notifications"
  on public.notification for select
  using (
    profile_id in (
      select id from public.profile where clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

create policy "profile update own notifications"
  on public.notification for update
  using (
    profile_id in (
      select id from public.profile where clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

create policy "service role manages notifications"
  on public.notification for all
  using (auth.role() = 'service_role');