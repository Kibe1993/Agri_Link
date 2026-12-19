-- Migration 170: Add posting_activity column to listing table
-- The activity (sell_produce, advertise_inputs, etc.) is known at creation time
-- but was not persisted. Without it, bracket_token_rate cannot be filtered by
-- activity at publication time, causing non-deterministic pricing for brackets
-- with multiple activities at different rates (e.g. supplier_dealer: 40 vs 150 KES).

alter table listing add column if not exists posting_activity posting_activity_enum;

comment on column listing.posting_activity is
  'The posting activity selected by the user at creation time (sell_produce, advertise_inputs, etc.). Used with commercial_bracket_id to resolve bracket_token_rate at publication time. NULL for legacy listings created before this column existed.';