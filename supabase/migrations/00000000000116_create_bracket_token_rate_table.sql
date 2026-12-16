-- Migration 116: Create bracket_token_rate table + RLS
-- Token rates per bracket per activity. Admin-configurable. No hardcoded charges.

create table if not exists bracket_token_rate (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references commercial_pricing_bracket(id) on delete cascade,
  activity posting_activity_enum not null,
  token_rate numeric(12,2) not null default 0,
  currency text not null default 'KES',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references profile(id) on delete set null,
  unique (bracket_id, activity),
  constraint chk_token_rate_nonneg check (token_rate >= 0)
);

-- RLS: public can read active rates; admin can manage all
alter table bracket_token_rate enable row level security;

drop policy if exists "public read active token rates" on bracket_token_rate;
create policy "public read active token rates"
  on bracket_token_rate for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "admin manage token rates" on bracket_token_rate;
create policy "admin manage token rates"
  on bracket_token_rate for all
  to authenticated
  using (is_admin())
  with check (is_admin());

comment on table bracket_token_rate is
  'Token rates per bracket per activity. Admin-configurable. numeric(12,2) for monetary precision. Changes apply to future listings only (pricing_snapshot preserves historical rates).';