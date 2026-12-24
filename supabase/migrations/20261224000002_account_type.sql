-- Editable account kind: student vs school.
--
-- HOW TO CHANGE A USER BY HAND:
--   Supabase Dashboard -> Table Editor -> public.users -> account_type
--   Allowed values: 'student', 'school', or blank (NULL).
--   - 'student' -> the user enters UniPath as a student on next login/refresh.
--   - 'school'  -> the user enters the school flow (profile setup first if
--                  incomplete), even without school signup metadata.
--   - blank     -> on next login the user is shown the Student / School
--                  chooser and must pick one before using the dashboard.
-- Staff access is separate: public.users.role (admin/support_agent) and
-- public.admin_users still control admin/support routing, so staff rows
-- keep account_type blank.

alter table public.users
  add column if not exists account_type text;

comment on column public.users.account_type is
  'Account kind: student, school, or NULL (blank = user must choose Student or School on next login). Editable in Table Editor to convert a user between student and school. Staff routing stays in role/admin_users.';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'users_account_type_check'
      and conrelid = 'public.users'::regclass
  ) then
    alter table public.users
      add constraint users_account_type_check
      check (account_type is null or account_type in ('student', 'school'));
  end if;
end $$;

create index if not exists users_account_type_idx
  on public.users (account_type);

-- Backfill only where the kind is already known. Anything still blank after
-- this is a manual/unknown account and will get the Student / School chooser.
-- Staff (role admin/support_agent or an active admin_users row) stay blank.

-- 1) Anyone already in a school workspace is a school account.
update public.users u
set account_type = 'school', updated_at = now()
where u.account_type is null
  and u.role = 'applicant'
  and exists (select 1 from public.school_members m where m.user_id = u.id)
  and not exists (
    select 1 from public.admin_users a
    where a.user_id = u.id and a.is_active
  );

-- 2) Normal signups recorded their choice in auth metadata.
update public.users u
set account_type = a.raw_user_meta_data ->> 'account_type', updated_at = now()
from auth.users a
where a.id = u.id
  and u.account_type is null
  and u.role = 'applicant'
  and a.raw_user_meta_data ->> 'account_type' in ('student', 'school')
  and not exists (
    select 1 from public.admin_users au
    where au.user_id = u.id and au.is_active
  );

-- New confirmed signups: copy the chosen kind from signup metadata.
-- No metadata choice -> NULL, so the chooser appears on first login.
-- A value already set by hand in the table is never overwritten.
create or replace function public.create_confirmed_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email_confirmed_at is null then
    return new;
  end if;

  insert into public.users (id, email, account_type)
  values (
    new.id,
    coalesce(new.email, new.id::text || '@unknown.local'),
    case
      when new.raw_user_meta_data ->> 'account_type' in ('student', 'school')
        then new.raw_user_meta_data ->> 'account_type'
      else null
    end
  )
  on conflict (id) do update
  set email = excluded.email,
      account_type = coalesce(public.users.account_type, excluded.account_type),
      updated_at = now();

  insert into public.user_profiles (user_id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
after insert or update of email_confirmed_at on auth.users
for each row execute function public.create_confirmed_auth_user();

-- Accounts created by hand in Auth (dashboard/SQL) may have no public.users
-- row yet. Create it now; blank account_type means they get the chooser.
insert into public.users (id, email, account_type)
select
  id,
  coalesce(email, id::text || '@unknown.local'),
  case
    when raw_user_meta_data ->> 'account_type' in ('student', 'school')
      then raw_user_meta_data ->> 'account_type'
    else null
  end
from auth.users
where email_confirmed_at is not null
on conflict (id) do nothing;

insert into public.user_profiles (user_id, full_name)
select id, coalesce(raw_user_meta_data ->> 'full_name', '')
from auth.users
where email_confirmed_at is not null
on conflict (user_id) do nothing;
