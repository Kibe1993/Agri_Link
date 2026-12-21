-- Migration 193: Create filtered_comment_log table with RLS.
-- PII-redacted log of comment filter rejections. Admin/moderator read only; service-role insert.

create table filtered_comment_log (
  id                  uuid primary key default gen_random_uuid(),
  target_category     target_category_enum not null,
  offering_id         uuid not null,
  comment_text_redacted text not null,
  filter_category     filter_category_enum not null,
  matched_patterns    jsonb not null default '{}'::jsonb,
  actor_profile_id    uuid references profile(id) on delete set null,
  visitor_identifier  text,
  parent_comment_id   uuid,
  created_at          timestamptz not null default now()
);

create index idx_filtered_comment_log_actor on filtered_comment_log(actor_profile_id, created_at desc) where actor_profile_id is not null;
create index idx_filtered_comment_log_category on filtered_comment_log(filter_category, created_at desc);

alter table filtered_comment_log enable row level security;

create policy "admin read filtered comment log" on filtered_comment_log for select to authenticated
  using (is_admin());
create policy "service role insert filtered comment log" on filtered_comment_log for insert with check (true);