-- Migration 194: Create interaction RPCs (set_listing_reaction, set_comment_reaction, reconcile_interaction_counters).
-- SECURITY DEFINER + set search_path pattern from migration 180.
-- Counter strategy: recompute from authoritative rows (self-healing), not ±1 delta.

-- set_listing_reaction: atomically upsert/delete reaction + recompute counts.
-- p_reaction null => remove reaction.
create or replace function set_listing_reaction(
  p_target_category target_category_enum,
  p_offering_id uuid,
  p_profile_id uuid,
  p_reaction reaction_type_enum default null
) returns table(reaction text, like_count bigint, dislike_count bigint)
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_like_count bigint;
  v_dislike_count bigint;
begin
  if p_reaction is not null then
    insert into listing_reaction (target_category, listing_id, service_offering_id, institutional_offering_id, profile_id, reaction)
    values (
      p_target_category,
      case when p_target_category = 'listing' then p_offering_id end,
      case when p_target_category = 'service_offering' then p_offering_id end,
      case when p_target_category = 'institutional_offering' then p_offering_id end,
      p_profile_id,
      p_reaction
    )
    on conflict on constraint uq_listing_reaction_listing do update set reaction = excluded.reaction
    on conflict on constraint uq_listing_reaction_service do update set reaction = excluded.reaction
    on conflict on constraint uq_listing_reaction_institution do update set reaction = excluded.reaction;
  else
    delete from listing_reaction
    where profile_id = p_profile_id
      and (
        (target_category = 'listing' and listing_id = p_offering_id)
        or (target_category = 'service_offering' and service_offering_id = p_offering_id)
        or (target_category = 'institutional_offering' and institutional_offering_id = p_offering_id)
      );
  end if;

  select count(*) filter (where reaction = 'like'),
         count(*) filter (where reaction = 'dislike')
  into v_like_count, v_dislike_count
  from listing_reaction
  where profile_id = p_profile_id
    and (
      (target_category = 'listing' and listing_id = p_offering_id)
      or (target_category = 'service_offering' and service_offering_id = p_offering_id)
      or (target_category = 'institutional_offering' and institutional_offering_id = p_offering_id)
    );

  return query select p_reaction::text, v_like_count, v_dislike_count;
end;
$$;

-- set_comment_reaction: atomically upsert/delete reaction + recompute comment counters.
create or replace function set_comment_reaction(
  p_comment_id uuid,
  p_profile_id uuid,
  p_reaction reaction_type_enum default null
) returns table(reaction text, like_count bigint, dislike_count bigint)
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_like_count bigint;
  v_dislike_count bigint;
begin
  if p_reaction is not null then
    insert into comment_reaction (comment_id, profile_id, reaction)
    values (p_comment_id, p_profile_id, p_reaction)
    on conflict on constraint uq_comment_reaction do update set reaction = excluded.reaction;
  else
    delete from comment_reaction where comment_id = p_comment_id and profile_id = p_profile_id;
  end if;

  select count(*) filter (where reaction = 'like'),
         count(*) filter (where reaction = 'dislike')
  into v_like_count, v_dislike_count
  from comment_reaction
  where comment_id = p_comment_id;

  update listing_comment
  set like_count = v_like_count, dislike_count = v_dislike_count
  where id = p_comment_id;

  return query select p_reaction::text, v_like_count, v_dislike_count;
end;
$$;

-- reconcile_interaction_counters: safety-net recompute of all comment counters.
-- Returns count of rows corrected. Scheduled via Vercel cron daily.
create or replace function reconcile_interaction_counters()
returns integer
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_corrected integer := 0;
begin
  update listing_comment c set
    like_count = sub.like_count,
    dislike_count = sub.dislike_count,
    reply_count = sub.reply_count
  from (
    select
      c2.id,
      coalesce(cr.like_count, 0) as like_count,
      coalesce(cr.dislike_count, 0) as dislike_count,
      coalesce(rc.reply_count, 0) as reply_count
    from listing_comment c2
    left join (
      select comment_id,
             count(*) filter (where reaction = 'like') as like_count,
             count(*) filter (where reaction = 'dislike') as dislike_count
      from comment_reaction
      group by comment_id
    ) cr on cr.comment_id = c2.id
    left join (
      select parent_comment_id, count(*) as reply_count
      from listing_comment
      where parent_comment_id is not null and deleted_at is null
      group by parent_comment_id
    ) rc on rc.parent_comment_id = c2.id
  ) sub
  where c.id = sub.id
    and (c.like_count <> sub.like_count or c.dislike_count <> sub.dislike_count or c.reply_count <> sub.reply_count);

  get diagnostics v_corrected = row_count;

  return v_corrected;
end;
$$;

grant execute on function set_listing_reaction(target_category_enum, uuid, uuid, reaction_type_enum) to authenticated;
grant execute on function set_comment_reaction(uuid, uuid, reaction_type_enum) to authenticated;
grant execute on function reconcile_interaction_counters() to authenticated;