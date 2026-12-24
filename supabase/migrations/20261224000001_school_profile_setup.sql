-- School profile onboarding: address/contact details and completion marker.
alter table public.schools
  add column if not exists address text,
  add column if not exists city text,
  add column if not exists contact_name text,
  add column if not exists whatsapp text,
  add column if not exists school_type text,
  add column if not exists website text,
  add column if not exists estimated_final_year_students integer,
  add column if not exists profile_completed_at timestamptz;

alter table public.schools
  drop constraint if exists schools_school_type_check,
  drop constraint if exists schools_estimated_final_year_students_check;

alter table public.schools
  add constraint schools_school_type_check
    check (school_type is null or school_type in ('public', 'private', 'other')),
  add constraint schools_estimated_final_year_students_check
    check (estimated_final_year_students is null or (estimated_final_year_students >= 0 and estimated_final_year_students <= 100000));

create index if not exists schools_profile_completed_idx
  on public.schools (profile_completed_at);
