-- Run once in your own Supabase SQL editor. Does not touch existing app tables.
begin;
create table if not exists public.overtone_snapshots (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 25 * 1024 * 1024)
);
alter table public.overtone_snapshots enable row level security;
revoke all on public.overtone_snapshots from public, anon, authenticated;
grant select, insert, update on public.overtone_snapshots to authenticated;
drop policy if exists overtone_select_own on public.overtone_snapshots;
drop policy if exists overtone_insert_own on public.overtone_snapshots;
drop policy if exists overtone_update_own on public.overtone_snapshots;
create policy overtone_select_own on public.overtone_snapshots for select to authenticated using ((select auth.uid()) = user_id);
create policy overtone_insert_own on public.overtone_snapshots for insert to authenticated with check ((select auth.uid()) = user_id);
create policy overtone_update_own on public.overtone_snapshots for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
