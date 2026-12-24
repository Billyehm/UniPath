-- Accredited centres added by UniPath admin for students to find, call and visit.
create table if not exists public.accredited_centres (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  contact_name text,
  phone text not null check (char_length(trim(phone)) >= 7),
  whatsapp text,
  email text,
  address text not null check (char_length(trim(address)) >= 3),
  city text not null check (char_length(trim(city)) >= 2),
  state text not null check (char_length(trim(state)) >= 2),
  latitude numeric check (latitude is null or (latitude >= -90 and latitude <= 90)),
  longitude numeric check (longitude is null or (longitude >= -180 and longitude <= 180)),
  google_maps_url text,
  services text[] not null default '{}',
  notes text,
  is_verified boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists accredited_centres_active_sort_idx
  on public.accredited_centres (is_active, sort_order, state, city, name);
create index if not exists accredited_centres_state_idx
  on public.accredited_centres (state);

drop trigger if exists accredited_centres_set_updated_at on public.accredited_centres;
create trigger accredited_centres_set_updated_at
before update on public.accredited_centres
for each row execute function public.set_updated_at();

alter table public.accredited_centres enable row level security;

grant select on public.accredited_centres to authenticated;
grant all on public.accredited_centres to service_role;

drop policy if exists "active accredited centres visible to signed-in users" on public.accredited_centres;
create policy "active accredited centres visible to signed-in users"
on public.accredited_centres
for select to authenticated
using (is_active = true or public.is_staff());
