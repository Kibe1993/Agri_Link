-- Migration 91: Create verification_submission and verification_review tables with RLS (Correction 6)
-- Design ref: design.md §2.12, §2.13 (Correction 6), §10.1
-- EARS ref: P6-R4, P6-R5, P10-R2

-- ============================================================================
-- verification_submission
-- ============================================================================
create table verification_submission (
  id uuid primary key default gen_random_uuid(),
  submitted_by_profile_id uuid not null references profile(id) on delete cascade,
  organisation_id uuid references organisation(id) on delete cascade,
  verification_type verification_type_enum not null,
  category_id uuid references category(id) on delete set null,
  evidence jsonb not null default '{}'::jsonb,
  evidence_documents text[] not null default '{}',
  status verification_submission_status_enum not null default 'draft',
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references profile(id) on delete set null,
  rejection_reason text,
  corrections_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_verification_submission_has_subject check (
    verification_type != 'institution' or organisation_id is not null
  )
);

create index idx_verification_submission_submitter
  on verification_submission(submitted_by_profile_id);
create index idx_verification_submission_organisation
  on verification_submission(organisation_id);
create index idx_verification_submission_status
  on verification_submission(status);
create index idx_verification_submission_type
  on verification_submission(verification_type);

-- ============================================================================
-- verification_review (append-only audit trail)
-- ============================================================================
create table verification_review (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references verification_submission(id) on delete restrict,
  reviewer_profile_id uuid references profile(id) on delete set null,
  decision verification_review_decision_enum not null,
  notes text,
  corrections_note text,
  previous_status verification_submission_status_enum,
  new_status verification_submission_status_enum,
  created_at timestamptz not null default now()
);

create index idx_verification_review_submission
  on verification_review(submission_id);
create index idx_verification_review_reviewer
  on verification_review(reviewer_profile_id);

-- ============================================================================
-- Triggers
-- ============================================================================
create trigger trg_verification_submission_updated_at
  before update on verification_submission
  for each row execute function set_updated_at();

-- ============================================================================
-- RLS
-- ============================================================================
alter table verification_submission enable row level security;
alter table verification_review enable row level security;

-- verification_submission policies:
-- Owner (submitter) can SELECT own submissions
create policy "verification_submission_owner_select"
  on verification_submission for select
  using (
    submitted_by_profile_id = current_profile_id()
    or is_admin()
  );

-- Owner can INSERT (create own submissions)
create policy "verification_submission_owner_insert"
  on verification_submission for insert
  with check (
    submitted_by_profile_id = current_profile_id()
  );

-- Owner can UPDATE own submissions (e.g., add evidence, resubmit)
create policy "verification_submission_owner_update"
  on verification_submission for update
  using (
    submitted_by_profile_id = current_profile_id()
  )
  with check (
    submitted_by_profile_id = current_profile_id()
  );

-- Admin can UPDATE (review submissions)
create policy "verification_submission_admin_update"
  on verification_submission for update
  using (is_admin())
  with check (true);

-- verification_review policies:
-- Admin can SELECT and INSERT reviews
create policy "verification_review_admin_select"
  on verification_review for select
  using (is_admin());

create policy "verification_review_admin_insert"
  on verification_review for insert
  with check (is_admin());

-- Submitter can SELECT reviews on their own submissions
create policy "verification_review_submitter_select"
  on verification_review for select
  using (
    exists (
      select 1 from verification_submission vs
      where vs.id = verification_review.submission_id
        and vs.submitted_by_profile_id = current_profile_id()
    )
  );