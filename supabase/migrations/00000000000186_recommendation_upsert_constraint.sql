-- Migration 186: Add composite unique constraint on recommendation table for upsert
-- Allows the service to upsert (ON CONFLICT) instead of insert, reducing write amplification.

-- First: deduplicate existing rows on (buyer_profile_id, listing_id, source), keeping the newest.
delete from recommendation r
where r.ctid not in (
  select min(r2.ctid)
  from recommendation r2
  group by r2.buyer_profile_id, r2.listing_id, r2.source
);

-- Then: add the unique constraint if it does not already exist.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'uq_recommendation_buyer_listing_source'
      and conrelid = 'recommendation'::regclass
  ) then
    alter table recommendation
      add constraint uq_recommendation_buyer_listing_source
      unique (buyer_profile_id, listing_id, source);
  end if;
end
$$;