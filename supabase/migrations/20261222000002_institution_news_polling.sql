-- Institution admission-news polling for ALL 752 institutions
-- (312 universities, 200 polytechnics, 240 colleges of education).
-- Public official pages are polled into a pending review queue; nothing is
-- published to students until an admin approves it. Approving creates a
-- university_updates News item, one in-app notification per student who
-- selected that institution, and one email-outbox row per such student
-- (respecting notification preferences). Dedupe is enforced with unique
-- constraints so re-polls, re-approvals and retries cannot duplicate.

create table if not exists public.news_sources (
  institution_id text primary key,
  institution_name text not null,
  institution_type text not null check (institution_type in ('university', 'polytechnic', 'college_of_education')),
  state text not null default '',
  ownership text not null default '',
  source_url text,
  source_kind text not null default 'website' check (source_kind in ('website', 'news', 'admissions', 'rss', 'sitemap')),
  verification_status text not null default 'missing' check (verification_status in ('verified_official', 'candidate_unverified', 'missing')),
  evidence text not null default '',
  polling_enabled boolean not null default true,
  health_status text not null default 'never_checked' check (health_status in ('never_checked', 'healthy', 'failing', 'skipped')),
  last_checked_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  consecutive_failures integer not null default 0 check (consecutive_failures >= 0),
  next_poll_at timestamptz,
  etag text,
  last_modified text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists news_sources_due_idx
  on public.news_sources (next_poll_at nulls first)
  where polling_enabled and verification_status = 'verified_official' and source_url is not null;
create index if not exists news_sources_type_status_idx
  on public.news_sources (institution_type, verification_status);

create table if not exists public.news_candidates (
  id uuid primary key default gen_random_uuid(),
  institution_id text not null references public.news_sources(institution_id) on delete cascade,
  source_url text not null,
  canonical_url text not null,
  content_hash text not null,
  title text not null check (char_length(title) between 4 and 300),
  summary text not null default '',
  category text not null default 'admission',
  matched_keywords text[] not null default '{}',
  published_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  discovered_at timestamptz not null default now(),
  reviewed_by uuid references public.users(id) on delete set null,
  reviewed_at timestamptz,
  university_update_id uuid references public.university_updates(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (institution_id, canonical_url)
);

create index if not exists news_candidates_status_discovered_idx
  on public.news_candidates (status, discovered_at desc);
create index if not exists news_candidates_hash_idx
  on public.news_candidates (institution_id, content_hash);
create index if not exists news_candidates_institution_idx
  on public.news_candidates (institution_id, status);

-- Official source link on published News items, plus the candidate it came
-- from (unique, so one candidate can only ever publish once).
alter table public.university_updates add column if not exists source_url text;
alter table public.university_updates add column if not exists source_candidate_id uuid;
create unique index if not exists university_updates_source_candidate_idx
  on public.university_updates (source_candidate_id)
  where source_candidate_id is not null;

-- Idempotent in-app notifications for polled news.
alter table public.notifications add column if not exists dedupe_key text;
create unique index if not exists notifications_dedupe_key_idx
  on public.notifications (dedupe_key)
  where dedupe_key is not null;

create table if not exists public.email_outbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  university_update_id uuid not null references public.university_updates(id) on delete cascade,
  to_email text not null,
  subject text not null,
  html_body text not null,
  text_body text not null,
  status text not null default 'pending' check (status in ('pending', 'config_needed', 'sending', 'sent', 'failed')),
  attempts integer not null default 0 check (attempts >= 0),
  last_error text,
  provider_message_id text,
  next_attempt_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, university_update_id)
);

create index if not exists email_outbox_due_idx
  on public.email_outbox (status, next_attempt_at nulls first);

drop trigger if exists news_sources_set_updated_at on public.news_sources;
create trigger news_sources_set_updated_at
before update on public.news_sources
for each row execute function public.set_updated_at();

drop trigger if exists news_candidates_set_updated_at on public.news_candidates;
create trigger news_candidates_set_updated_at
before update on public.news_candidates
for each row execute function public.set_updated_at();

drop trigger if exists email_outbox_set_updated_at on public.email_outbox;
create trigger email_outbox_set_updated_at
before update on public.email_outbox
for each row execute function public.set_updated_at();

alter table public.news_sources enable row level security;
alter table public.news_candidates enable row level security;
alter table public.email_outbox enable row level security;

grant select on public.news_sources to authenticated;
grant select on public.news_candidates to authenticated;
grant select on public.email_outbox to authenticated;
grant all on public.news_sources to service_role;
grant all on public.news_candidates to service_role;
grant all on public.email_outbox to service_role;

drop policy if exists "news sources visible to staff" on public.news_sources;
create policy "news sources visible to staff"
on public.news_sources
for select to authenticated
using (public.is_staff());

drop policy if exists "news candidates visible to staff" on public.news_candidates;
create policy "news candidates visible to staff"
on public.news_candidates
for select to authenticated
using (public.is_staff());

drop policy if exists "email outbox visible to staff" on public.email_outbox;
create policy "email outbox visible to staff"
on public.email_outbox
for select to authenticated
using (public.is_staff());
