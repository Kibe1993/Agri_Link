-- P3-008: Add paused state + make moderation_status nullable for drafts
-- Spec: §5.5.1 R10 (distinct status interaction)
-- Spec: §5.5.1 R16 (pause preserves for reactivation, distinct from admin suspend)
-- Fix: F3.3 (draft should not be in pending_review), F3.6 (pause conflated with suspend)

-- Add 'paused' to listing_status_enum (seller-initiated pause, distinct from admin 'suspended')
alter type listing_status_enum add value if not exists 'paused';

-- Make moderation_status nullable so drafts can have null (a draft is not under review)
alter table listing alter column moderation_status drop not null;
alter table listing alter column moderation_status drop default;