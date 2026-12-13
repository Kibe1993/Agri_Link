-- P3-001: Add corrections_requested to listing_status_enum
-- Spec: §5.5.1 R10 (canonical 10-state machine), §6.6 R12
-- Fix: F3.1

alter type listing_status_enum add value if not exists 'corrections_requested';