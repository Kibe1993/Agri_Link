-- Migration 187: Interactivity enums and behavioural event type extension
-- Adds shared enums for the listing interactivity system and extends behavioural_event_type_enum.
-- Additive, forward-only. No existing types removed.

create type target_category_enum as enum ('listing', 'service_offering', 'institutional_offering');
create type reaction_type_enum as enum ('like', 'dislike');
create type comment_status_enum as enum ('visible', 'hidden', 'removed');
create type comment_report_reason_enum as enum (
  'unrelated_advertisement',
  'spam',
  'fraudulent_promotion',
  'harassment',
  'abuse',
  'misleading_information',
  'inappropriate_content',
  'other'
);
create type comment_moderation_action_enum as enum ('hide', 'remove', 'restore');
create type share_method_enum as enum ('native', 'copy_link', 'whatsapp', 'other');
create type share_status_enum as enum ('initiated', 'completed');
create type filter_category_enum as enum (
  'pricing',
  'contact_solicitation',
  'listing_circumvention',
  'circumvention_attempt',
  'duplicate',
  'spam',
  'internal_error'
);

-- Additive behavioural event type extension (spec §6.9).
-- alter type ... add value cannot run inside a transaction block; Supabase CLI handles this.
alter type behavioural_event_type_enum add value if not exists 'listing_liked';
alter type behavioural_event_type_enum add value if not exists 'listing_disliked';
alter type behavioural_event_type_enum add value if not exists 'comment_posted';
alter type behavioural_event_type_enum add value if not exists 'comment_liked';
-- Additive notification type extension (spec §5.7.1 R5).
-- The notification_type column is notification_type_enum (not text as design assumed).
alter type notification_type_enum add value if not exists 'comment_received';
alter type notification_type_enum add value if not exists 'reply_received';
alter type notification_type_enum add value if not exists 'comment_moderation';