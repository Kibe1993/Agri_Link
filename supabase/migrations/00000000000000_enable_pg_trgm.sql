-- Enable pg_trgm extension for trigram / approximate matching.
create extension if not exists pg_trgm with schema extensions;

-- Enable pgcrypto for gen_random_uuid() if not already available.
create extension if not exists pgcrypto with schema extensions;