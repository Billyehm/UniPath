create table if not exists public.guided_step_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  stage_id text not null,
  completed boolean not null default false,
  checked_items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, stage_id)
);

create index if not exists guided_step_progress_user_id_idx
  on public.guided_step_progress(user_id);

drop trigger if exists guided_step_progress_set_updated_at on public.guided_step_progress;
create trigger guided_step_progress_set_updated_at
before update on public.guided_step_progress
for each row execute function public.set_updated_at();

alter table public.guided_step_progress enable row level security;

grant select, insert, update, delete on public.guided_step_progress to authenticated;
grant all on public.guided_step_progress to service_role;

drop policy if exists "guided progress visible to owner or staff" on public.guided_step_progress;
create policy "guided progress visible to owner or staff"
on public.guided_step_progress
for select to authenticated
using (user_id = (select auth.uid()) or public.is_staff());

drop policy if exists "owners create guided progress" on public.guided_step_progress;
create policy "owners create guided progress"
on public.guided_step_progress
for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "owners update guided progress" on public.guided_step_progress;
create policy "owners update guided progress"
on public.guided_step_progress
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "owners delete guided progress" on public.guided_step_progress;
create policy "owners delete guided progress"
on public.guided_step_progress
for delete to authenticated
using (user_id = (select auth.uid()));
