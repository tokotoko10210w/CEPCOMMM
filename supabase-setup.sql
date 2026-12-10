-- Run this in Supabase Dashboard -> SQL Editor.
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text not null check (char_length(last_name) between 1 and 60),
  email text not null unique check (char_length(email) <= 254),
  created_at timestamptz not null default now()
);

alter table public.registrations enable row level security;

-- Public visitors can submit registrations, but cannot read or change any records.
drop policy if exists "Anyone can register" on public.registrations;
create policy "Anyone can register" on public.registrations
  for insert to anon, authenticated with check (true);

-- Only the designated admin account can view registrations.
drop policy if exists "Only CEPCOM admin can view registrations" on public.registrations;
create policy "Only CEPCOM admin can view registrations" on public.registrations
  for select to authenticated
  using ((auth.jwt() ->> 'email') = 'cepcom00@gmail.com');

-- No public update/delete policies are created.
