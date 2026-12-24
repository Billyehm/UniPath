-- School verification: a school account cannot fully use UniPath (add/import
-- students, pay, Analysis) until UniPath staff approve its documents.
--
-- Why: CAC registration alone does not prove a real school, and there is no
-- single national school number. The strongest proof is the State Ministry
-- of Education / SUBEB / state quality-assurance approval letter or
-- certificate of registration for that school at that address, checked by a
-- person. WAEC/NECO centre numbers and state EMIS codes are supporting
-- identifiers only. This is a UniPath review, not automatic government
-- verification.
--
-- Current status lives on public.schools.verification_status for gating:
--   not_submitted | pending_review | approved | rejected | needs_more_info
-- Every submission/review is kept in public.school_verifications.
-- Documents live in the PRIVATE 'school-verification' storage bucket and are
-- only reached through authenticated server APIs (service role + signed URLs).

alter table public.schools
  add column if not exists verification_status text not null default 'not_submitted',
  add column if not exists verification_reviewed_at timestamptz,
  add column if not exists verification_review_note text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'schools_verification_status_check'
      and conrelid = 'public.schools'::regclass
  ) then
    alter table public.schools
      add constraint schools_verification_status_check
      check (verification_status in ('not_submitted', 'pending_review', 'approved', 'rejected', 'needs_more_info'));
  end if;
end $$;

-- Ownership types used by verification (public = government).
alter table public.schools
  drop constraint if exists schools_school_type_check;
alter table public.schools
  add constraint schools_school_type_check
    check (school_type is null or school_type in ('public', 'private', 'faith', 'community', 'other'));

create index if not exists schools_verification_status_idx
  on public.schools (verification_status);

create table if not exists public.school_verifications (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  submitted_by uuid references public.users(id) on delete set null,
  ownership_type text not null check (ownership_type in ('public', 'private', 'faith', 'community', 'other')),
  approval_number text,
  issuing_body text,
  approval_expiry_date date,
  cac_number text,
  waec_centre_number text,
  neco_centre_number text,
  state_school_code text,
  napps_id text,
  notes text,
  -- [{slot, path, name, mime, size, uploaded_at}] in the private bucket.
  documents jsonb not null default '[]'::jsonb,
  status text not null default 'pending_review'
    check (status in ('pending_review', 'approved', 'rejected', 'needs_more_info')),
  review_note text,
  review_checklist jsonb not null default '{}'::jsonb,
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists school_verifications_school_idx
  on public.school_verifications (school_id, created_at desc);
create index if not exists school_verifications_status_idx
  on public.school_verifications (status, created_at);
create index if not exists school_verifications_cac_idx
  on public.school_verifications (lower(cac_number)) where cac_number is not null;
create index if not exists school_verifications_approval_idx
  on public.school_verifications (lower(approval_number)) where approval_number is not null;
create index if not exists school_verifications_waec_idx
  on public.school_verifications (lower(waec_centre_number)) where waec_centre_number is not null;
create index if not exists school_verifications_neco_idx
  on public.school_verifications (lower(neco_centre_number)) where neco_centre_number is not null;

drop trigger if exists school_verifications_set_updated_at on public.school_verifications;
create trigger school_verifications_set_updated_at
before update on public.school_verifications
for each row execute function public.set_updated_at();

alter table public.school_verifications enable row level security;

grant select on public.school_verifications to authenticated;
grant all on public.school_verifications to service_role;

drop policy if exists "school members read own verifications" on public.school_verifications;
create policy "school members read own verifications"
on public.school_verifications
for select to authenticated
using (
  public.is_staff()
  or exists (
    select 1 from public.school_members m
    where m.school_id = school_verifications.school_id
      and m.user_id = (select auth.uid())
  )
);
-- No insert/update/delete policies for authenticated: writes go through the
-- server APIs with the service role after membership/staff checks.

-- Private document bucket: PDF/JPG/PNG/WebP, max 10MB per file.
-- No storage policies are created for authenticated users, so documents are
-- never publicly readable; the APIs upload with the service role and hand
-- staff short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'school-verification',
  'school-verification',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
