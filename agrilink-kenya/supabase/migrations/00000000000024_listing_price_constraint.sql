-- P3-004: Fix listing price constraint (remove default 0)
-- Spec: §5.5.1 R4 (no placeholder price — price: 0 rejected)
-- Fix: F3.4

-- Drop the default value so price must be explicitly provided
alter table listing alter column price drop default;

-- Add check constraint: price must be positive
alter table listing add constraint price_positive check (price > 0);