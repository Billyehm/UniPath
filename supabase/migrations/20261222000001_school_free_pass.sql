-- School dashboard, roster free passes and student access
-- School students registered with a roster email receive full access after
-- the school invoice is paid. Individual students keep the paid route.

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_email text not null,
  contact_phone text,
  state text,
  price_per_student_kobo integer not null default 100000 check (price_per_student_kobo >= 0),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.school_members (
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now(),
  primary key (school_id, user_id)
);

create table if not exists public.school_students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  email text not null check (email = lower(email)),
  full_name text,
  user_id uuid references public.users(id) on delete set null,
  status text not null default 'invited' check (status in ('invited', 'registered', 'free_pass', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, email)
);

create unique index if not exists school_students_active_email_idx
  on public.school_students(email)
  where status <> 'removed';
create index if not exists school_students_school_status_idx
  on public.school_students(school_id, status, created_at desc);
create index if not exists school_members_user_idx
  on public.school_members(user_id);

create table if not exists public.school_invoices (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  reference text not null unique,
  student_count integer not null check (student_count >= 0),
  price_per_student_kobo integer not null check (price_per_student_kobo >= 0),
  amount_kobo integer not null check (amount_kobo >= 0),
  status text not null default 'pending' check (status in ('pending', 'successful', 'failed')),
  environment text not null default 'sandbox' check (environment in ('sandbox', 'live')),
  provider_response jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists school_invoices_school_created_idx
  on public.school_invoices(school_id, created_at desc);

create table if not exists public.student_access (
  user_id uuid primary key references public.users(id) on delete cascade,
  source text not null check (source in ('individual', 'school')),
  school_id uuid references public.schools(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'revoked')),
  granted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists schools_set_updated_at on public.schools;
create trigger schools_set_updated_at
before update on public.schools
for each row execute function public.set_updated_at();

drop trigger if exists school_students_set_updated_at on public.school_students;
create trigger school_students_set_updated_at
before update on public.school_students
for each row execute function public.set_updated_at();

drop trigger if exists school_invoices_set_updated_at on public.school_invoices;
create trigger school_invoices_set_updated_at
before update on public.school_invoices
for each row execute function public.set_updated_at();

drop trigger if exists student_access_set_updated_at on public.student_access;
create trigger student_access_set_updated_at
before update on public.student_access
for each row execute function public.set_updated_at();

alter table public.schools enable row level security;
alter table public.school_members enable row level security;
alter table public.school_students enable row level security;
alter table public.school_invoices enable row level security;
alter table public.student_access enable row level security;

grant select on public.schools to authenticated;
grant select on public.school_members to authenticated;
grant select on public.school_students to authenticated;
grant select on public.school_invoices to authenticated;
grant select on public.student_access to authenticated;
grant all on public.schools to service_role;
grant all on public.school_members to service_role;
grant all on public.school_students to service_role;
grant all on public.school_invoices to service_role;
grant all on public.student_access to service_role;

drop policy if exists "schools visible to members or staff" on public.schools;
create policy "schools visible to members or staff"
on public.schools
for select to authenticated
using (
  public.is_staff()
  or exists (
    select 1 from public.school_members
    where school_members.school_id = schools.id
      and school_members.user_id = (select auth.uid())
  )
);

drop policy if exists "school members visible to self or staff" on public.school_members;
create policy "school members visible to self or staff"
on public.school_members
for select to authenticated
using (user_id = (select auth.uid()) or public.is_staff());

drop policy if exists "school students visible to school members or staff" on public.school_students;
create policy "school students visible to school members or staff"
on public.school_students
for select to authenticated
using (
  user_id = (select auth.uid())
  or public.is_staff()
  or exists (
    select 1 from public.school_members
    where school_members.school_id = school_students.school_id
      and school_members.user_id = (select auth.uid())
  )
);

drop policy if exists "school invoices visible to school members or staff" on public.school_invoices;
create policy "school invoices visible to school members or staff"
on public.school_invoices
for select to authenticated
using (
  public.is_staff()
  or exists (
    select 1 from public.school_members
    where school_members.school_id = school_invoices.school_id
      and school_members.user_id = (select auth.uid())
  )
);

drop policy if exists "student access visible to owner or staff" on public.student_access;
create policy "student access visible to owner or staff"
on public.student_access
for select to authenticated
using (user_id = (select auth.uid()) or public.is_staff());
