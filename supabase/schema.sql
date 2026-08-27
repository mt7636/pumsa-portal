-- ============================================================
-- PUMSA Funding Portal — Supabase Schema
-- Run this whole file in Supabase SQL Editor (Dashboard > SQL Editor > New Query)
-- ============================================================

-- ---------- USERS ----------
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,           -- login code, e.g. 'sp1282' or 'MSAadmin'
  name text not null,
  is_admin boolean not null default false,
  email text,                          -- used for "person in charge" email reminders
  created_at timestamptz not null default now()
);

-- ---------- EVENTS ----------
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,

  -- Basic info
  event_name text not null,
  event_date date not null,
  start_time time not null,
  end_time time not null,
  location text not null,
  person_in_charge text not null,
  person_in_charge_email text,
  agenda text,

  -- Financials — array of {item, cost}
  line_items jsonb not null default '[]'::jsonb,
  total_cost numeric generated always as (
    (select coalesce(sum((item->>'cost')::numeric), 0)
     from jsonb_array_elements(line_items) as item)
  ) stored,

  -- Status workflow
  status text not null default 'draft'
    check (status in ('draft', 'requested', 'approved', 'denied', 'too_late')),

  -- Admin-only: funding sources tagged for this event
  funding_sources text[] not null default '{}',

  -- Post-event
  photo_url text,
  photo_uploaded_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at fresh
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_events_updated_at on events;
create trigger trg_events_updated_at
  before update on events
  for each row execute procedure set_updated_at();

-- ---------- Row Level Security ----------
-- We authenticate via our own `code` login (not Supabase Auth), so all reads/writes
-- go through Next.js API routes using the SERVICE ROLE key (server-side only).
-- RLS stays ON with no public policies, meaning the anon/public key can do nothing.
alter table users enable row level security;
alter table events enable row level security;

-- ---------- Seed: admin account ----------
-- Change the code/name below before running, or update after via SQL/UI.
insert into users (code, name, is_admin, email)
values ('MSAadmin', 'MSA Admin', true, null)
on conflict (code) do nothing;

-- ---------- Helpful indexes ----------
create index if not exists idx_events_user_id on events(user_id);
create index if not exists idx_events_status on events(status);
create index if not exists idx_events_event_date on events(event_date);
