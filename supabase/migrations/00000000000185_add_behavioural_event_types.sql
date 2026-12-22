-- Migration 185: Add missing behavioural event enum values
-- Extends behavioural_event_type_enum with values needed for richer personalisation signals.

alter type behavioural_event_type_enum add value if not exists 'recommendation_click';
alter type behavioural_event_type_enum add value if not exists 'saved_search_create';
alter type behavioural_event_type_enum add value if not exists 'category_explored';
alter type behavioural_event_type_enum add value if not exists 'listing_unsave';