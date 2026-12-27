-- Migration 197: Extend behavioural_event_type_enum with interaction event types
-- These event types are already used by server-side callers (reaction.service,
-- comment.service, favorite.service) but were missing from the DB enum,
-- causing silent insert failures (recordEvent swallows errors).

alter type behavioural_event_type_enum add value if not exists 'listing_liked';
alter type behavioural_event_type_enum add value if not exists 'listing_disliked';
alter type behavioural_event_type_enum add value if not exists 'comment_posted';
alter type behavioural_event_type_enum add value if not exists 'comment_liked';