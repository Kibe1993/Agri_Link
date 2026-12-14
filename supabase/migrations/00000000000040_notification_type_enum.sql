-- Notification type enum: canonical types from §5.11.1 R1.

create type notification_type_enum as enum (
  'listing_submitted',
  'payment_confirmed',
  'moderation_approved',
  'moderation_rejected',
  'corrections_requested',
  'listing_expiry',
  'renewal',
  'account_event'
);

-- Delete notifications with non-matching types before altering column.
delete from notification
where notification_type not in (
  'listing_submitted', 'payment_confirmed', 'moderation_approved',
  'moderation_rejected', 'corrections_requested', 'listing_expiry',
  'renewal', 'account_event'
);

-- Map old type values to new enum values.
update notification set notification_type = 'moderation_approved' where notification_type = 'listing_approved';
update notification set notification_type = 'moderation_rejected' where notification_type = 'listing_rejected';
update notification set notification_type = 'corrections_requested' where notification_type = 'listing_corrections_requested';
update notification set notification_type = 'payment_confirmed' where notification_type = 'listing_payment_successful';
update notification set notification_type = 'listing_expiry' where notification_type in ('listing_expiring_soon', 'listing_expired');
update notification set notification_type = 'account_event' where notification_type in ('buyer_request_published', 'account_action_required');

-- Alter column to enum.
alter table notification
  alter column notification_type type notification_type_enum
  using notification_type::notification_type_enum;