-- P8-002: support_ticket table + RLS
-- Spec: §5.12.1 R16

create type support_ticket_status_enum as enum ('open', 'in_progress', 'resolved', 'closed');

create table if not exists support_ticket (
  id uuid primary key default gen_random_uuid(),
  requester_profile_id uuid not null references profile(id) on delete cascade,
  subject text not null check (char_length(subject) <= 200),
  description text not null check (char_length(description) <= 5000),
  status support_ticket_status_enum not null default 'open',
  assigned_to uuid references profile(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index idx_support_ticket_requester on support_ticket(requester_profile_id);
create index idx_support_ticket_status on support_ticket(status);
create index idx_support_ticket_created on support_ticket(created_at desc);

alter table support_ticket enable row level security;

create policy "requester read own tickets"
  on support_ticket for select
  to authenticated
  using (requester_profile_id = current_profile_id() or is_admin());

create policy "authenticated insert own tickets"
  on support_ticket for insert
  to authenticated
  with check (requester_profile_id = current_profile_id());

create policy "admin update tickets"
  on support_ticket for update
  to authenticated
  using (is_admin())
  with check (is_admin());

create trigger trg_support_ticket_updated_at
  before update on support_ticket
  for each row execute function set_updated_at();