-- Migration 190: Create comment_report table with RLS.
-- Separate from the listing report table (which has listing_id NOT NULL FK).
-- Reuses existing report_status_enum ('open','assigned','resolved','dismissed') from migration 31.

create table comment_report (
  id                  uuid primary key default gen_random_uuid(),
  comment_id          uuid not null references listing_comment(id) on delete cascade,
  reporter_profile_id uuid not null references profile(id) on delete cascade,
  reason              comment_report_reason_enum not null,
  description         text check (description is null or char_length(description) <= 1000),
  status              report_status_enum not null default 'open',
  assigned_to         uuid references profile(id) on delete set null,
  resolution_note     text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  resolved_at         timestamptz,
  constraint uq_comment_report unique (comment_id, reporter_profile_id)
);

create index idx_comment_report_comment on comment_report(comment_id);
create index idx_comment_report_status on comment_report(status, created_at desc);

create trigger trg_comment_report_updated_at
  before update on comment_report for each row execute function set_updated_at();

alter table comment_report enable row level security;

create policy "reporter read own comment reports" on comment_report for select to authenticated
  using (reporter_profile_id = current_profile_id());
create policy "reporter insert own comment reports" on comment_report for insert to authenticated
  with check (reporter_profile_id = current_profile_id());