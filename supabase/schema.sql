-- Haultrex Logistics — Supabase PostgreSQL Schema & Admin Role Policies
-- Run this script in your Supabase SQL Editor.

create table if not exists public.shipments (
  id text primary key,
  tracking text not null unique,
  created text not null,
  status text not null,
  current_location text not null default '',
  mode text not null,
  carrier text not null default '',
  sender text not null default '',
  sender_email text not null default '',
  sender_phone text not null default '',
  origin_street text not null default '',
  origin_city text not null default '',
  origin_region text not null default '',
  origin_postal text not null default '',
  origin_country text not null default '',
  recipient text not null default '',
  recipient_email text not null default '',
  recipient_phone text not null default '',
  destination_street text not null default '',
  destination_city text not null default '',
  destination_region text not null default '',
  destination_postal text not null default '',
  destination_country text not null default '',
  cargo text not null default '',
  packages text not null default '1',
  weight text not null default '',
  dimensions text not null default '',
  pickup text not null default '',
  estimated text not null default '',
  custom_fee text not null default '0.00',
  total text not null default '0.00',
  paid text not null default '0.00',
  payment_method text not null default '',
  payment_reference text not null default '',
  payment_status text not null default 'Pending',
  notes text not null default '',
  created_at timestamptz not null default now()
);

alter table public.shipments
  add column if not exists current_location text not null default '';

create index if not exists idx_shipments_tracking on public.shipments (tracking);

create table if not exists public.tracking_updates (
  id text primary key,
  shipment_id text not null references public.shipments(id) on delete cascade,
  status text not null,
  location text not null default '',
  description text not null default '',
  timestamp timestamptz not null default now()
);

create index if not exists idx_tracking_updates_shipment_id on public.tracking_updates (shipment_id, timestamp desc);

create table if not exists public.email_drafts (
  id text primary key,
  shipment_id text references public.shipments(id) on delete set null,
  tracking text not null default '',
  recipient text not null default '',
  subject text not null default '',
  body text not null default '',
  updated timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

alter table public.shipments enable row level security;
alter table public.tracking_updates enable row level security;
alter table public.email_drafts enable row level security;
alter table public.admin_users enable row level security;

-- Authoritative admin check: supports either Supabase Auth app_metadata.role = 'admin'
-- OR membership in public.admin_users with role = 'admin'.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
    or coalesce((auth.jwt() -> 'app_metadata' -> 'roles') ? 'admin', false)
    or coalesce((auth.jwt() -> 'app_metadata' ->> 'is_admin')::boolean, false)
    or exists (
      select 1
      from public.admin_users au
      where au.user_id = auth.uid()
        and au.role = 'admin'
    );
$$;

-- Clean up prior permissive policies if upgrading an existing database
drop policy if exists "Allow spa access shipments" on public.shipments;
drop policy if exists "Allow spa access tracking_updates" on public.tracking_updates;
drop policy if exists "Allow spa access email_drafts" on public.email_drafts;

drop policy if exists "Public read shipments" on public.shipments;
drop policy if exists "Public quote insert shipments" on public.shipments;
drop policy if exists "Admin manage shipments" on public.shipments;

create policy "Public read shipments" on public.shipments
  for select using (true);
create policy "Public quote insert shipments" on public.shipments
  for insert with check (true);
create policy "Admin manage shipments" on public.shipments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read tracking_updates" on public.tracking_updates;
drop policy if exists "Public quote insert tracking_updates" on public.tracking_updates;
drop policy if exists "Admin manage tracking_updates" on public.tracking_updates;

create policy "Public read tracking_updates" on public.tracking_updates
  for select using (true);
create policy "Public quote insert tracking_updates" on public.tracking_updates
  for insert with check (true);
create policy "Admin manage tracking_updates" on public.tracking_updates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage email_drafts" on public.email_drafts;
create policy "Admin manage email_drafts" on public.email_drafts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own admin role" on public.admin_users;
create policy "Users read own admin role" on public.admin_users
  for select to authenticated using (auth.uid() = user_id);

grant usage on schema public to anon, authenticated;
grant select, insert on public.shipments to anon;
grant select, insert, update, delete on public.shipments to authenticated;
grant select, insert on public.tracking_updates to anon;
grant select, insert, update, delete on public.tracking_updates to authenticated;
grant select, insert, update, delete on public.email_drafts to authenticated;
grant select on public.admin_users to authenticated;
grant execute on function public.is_admin() to authenticated;
