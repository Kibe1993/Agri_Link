-- Migration 137: Add updated_at triggers to 5 tables missing them
-- Fixes: M-12 (commercial_pricing_bracket), M-13 (bracket_token_rate),
--        M-14 (category_bracket_mapping), M-15 (category_relationship),
--        M-16 (recommendation_weight).
--
-- What: Creates trg_<table>_updated_at BEFORE UPDATE triggers using the existing
--       set_updated_at() function from migration 2.
-- Why:  These tables have updated_at columns but no trigger, so updated_at never
--       auto-updates on UPDATE.
-- Affects: 5 tables. Idempotent (drop if exists first).
-- Existing data: No data affected.
-- Downtime: None. Trigger creation is fast.
-- Rollback: drop trigger trg_<table>_updated_at on <table>; (for each of the 5).
-- Verify: UPDATE any row → updated_at changes; count of trg_%_updated_at triggers = 5 (new).

drop trigger if exists trg_commercial_pricing_bracket_updated_at on commercial_pricing_bracket;
create trigger trg_commercial_pricing_bracket_updated_at
  before update on commercial_pricing_bracket
  for each row execute function set_updated_at();

drop trigger if exists trg_bracket_token_rate_updated_at on bracket_token_rate;
create trigger trg_bracket_token_rate_updated_at
  before update on bracket_token_rate
  for each row execute function set_updated_at();

drop trigger if exists trg_category_bracket_mapping_updated_at on category_bracket_mapping;
create trigger trg_category_bracket_mapping_updated_at
  before update on category_bracket_mapping
  for each row execute function set_updated_at();

drop trigger if exists trg_category_relationship_updated_at on category_relationship;
create trigger trg_category_relationship_updated_at
  before update on category_relationship
  for each row execute function set_updated_at();

drop trigger if exists trg_recommendation_weight_updated_at on recommendation_weight;
create trigger trg_recommendation_weight_updated_at
  before update on recommendation_weight
  for each row execute function set_updated_at();