-- Migration 149: Add credit_cost column to bracket_token_rate
-- Allows per-bracket per-activity credit costs (how many credits a publication costs).
-- Default is 1 credit per publication, overridable per bracket × activity.
-- Falls back to pricing_config key 'publication_credit_cost_default' when no specific rule exists.

alter table bracket_token_rate
  add column if not exists credit_cost int not null default 1
  constraint chk_credit_cost_positive check (credit_cost > 0);

comment on column bracket_token_rate.credit_cost is
  'Number of credits required to publish a listing for this bracket × activity. Default 1. Configurable per bracket × activity.';