-- P8-003: audit_log immutability triggers
-- Spec: §5.12.1 R13 (audit log immutability — no UPDATE/DELETE)
-- Fix: F1.7 fully resolved (SELECT admin-only + immutability)

create or replace function prevent_audit_log_modification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  raise exception 'audit_log is immutable: UPDATE and DELETE are not permitted'
    using errcode = 'P0003';
end;
$$;

create trigger trg_prevent_audit_log_update
  before update on audit_log
  for each row execute function prevent_audit_log_modification();

create trigger trg_prevent_audit_log_delete
  before delete on audit_log
  for each row execute function prevent_audit_log_modification();