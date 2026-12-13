-- P3-010: Add expiry_warning_sent column for expiring-soon notifications
-- Spec: §5.19.1 R5 (expiring soon notification — expiry_warning_sent flag prevents duplicate warnings)

alter table listing add column if not exists expiry_warning_sent boolean not null default false;