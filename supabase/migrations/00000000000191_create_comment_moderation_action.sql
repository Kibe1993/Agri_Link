-- Migration 191: Create comment_moderation_action table (append-only) with RLS.
-- No UPDATE or DELETE policies — append-only enforced at DB level.

create table comment_moderation_action (
  id                     uuid primary key default gen_random_uuid(),
  comment_id             uuid not null references listing_comment(id) on delete cascade,
  moderator_clerk_user_id text not null,
  action                 comment_moderation_action_enum not null,
  reason                 text not null check (char_length(reason) <= 1000),
  before_status          comment_status_enum not null,
  after_status           comment_status_enum not null,
  created_at             timestamptz not null default now()
);

create index idx_comment_mod_action_comment on comment_moderation_action(comment_id, created_at desc);

alter table comment_moderation_action enable row level security;

create policy "admin read comment moderation actions" on comment_moderation_action for select to authenticated
  using (is_admin());