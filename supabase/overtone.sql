-- Overtone's synced progress: one private row per person. Touches no other table.
create table public.overtone_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  acks jsonb not null default '{}'::jsonb check (jsonb_typeof(acks) = 'object' and octet_length(acks::text) <= 65536),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 25 * 1024 * 1024)
);
comment on table public.overtone_sync is 'Overtone guitar app: synced learning progress, one row per person.';
alter table public.overtone_sync enable row level security;
revoke all on public.overtone_sync from public, anon, authenticated;
grant select, insert, update on public.overtone_sync to authenticated;
create policy overtone_sync_select_own on public.overtone_sync for select to authenticated using ((select auth.uid()) = user_id);
create policy overtone_sync_insert_own on public.overtone_sync for insert to authenticated with check ((select auth.uid()) = user_id);
create policy overtone_sync_update_own on public.overtone_sync for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
