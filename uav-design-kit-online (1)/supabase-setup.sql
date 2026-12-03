-- Run once in Supabase: SQL Editor > New query > paste > Run.

create table if not exists public.designs (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.designs enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on public.designs to authenticated;

-- Only signed-in users (accounts you invite) can read and write the shared design.
create policy "team read"   on public.designs for select to authenticated using (true);
create policy "team insert" on public.designs for insert to authenticated with check (true);
create policy "team update" on public.designs for update to authenticated using (true) with check (true);

-- Private file bucket for the Files page.
insert into storage.buckets (id, name, public) values ('team-files', 'team-files', false)
on conflict (id) do nothing;

create policy "team files read"   on storage.objects for select to authenticated using (bucket_id = 'team-files');
create policy "team files add"    on storage.objects for insert to authenticated with check (bucket_id = 'team-files');
create policy "team files change" on storage.objects for update to authenticated using (bucket_id = 'team-files');
create policy "team files delete" on storage.objects for delete to authenticated using (bucket_id = 'team-files');
