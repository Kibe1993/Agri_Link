-- Migration 168: Add mime_type column to pending_media_upload
-- Stores the declared MIME type from the client at upload-url request time
-- so that confirmMediaUpload can compare it against the provider-reported
-- content type without hardcoding "application/octet-stream".
-- Additive: does not modify or drop any existing column.

alter table pending_media_upload
  add column mime_type text not null default 'application/octet-stream';

comment on column pending_media_upload.mime_type is
  'Declared MIME type from the client at upload-url request time. Used during confirmation to verify against the provider-reported content type.';