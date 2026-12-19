-- Migration 157: Tighten nl_search_interpretation RLS
-- Problem: INSERT policy on nl_search_interpretation uses `with check (true)`
--   which allows anonymous users to insert data.
-- Fix: Drop the permissive policy and create one that requires authentication.
-- Reversible: Drop the new policy and recreate the old one.

drop policy if exists "Anyone can insert search interpretations" on nl_search_interpretation;
drop policy if exists "nl_search_interpretation_insert_all" on nl_search_interpretation;
drop policy if exists "nl_search_interpretation_insert_authenticated" on nl_search_interpretation;

create policy "nl_search_interpretation_insert_authenticated"
  on nl_search_interpretation for insert
  to authenticated
  with check (true);

comment on policy "nl_search_interpretation_insert_authenticated" on nl_search_interpretation is
  'Only authenticated users can insert search interpretations. Prevents anonymous data pollution.';