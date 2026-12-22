-- Referral airtime rewards
-- Rule: one reward per referred student and per referred phone number.
-- A reward is created only after verification and payment are both complete.

create table if not exists public.referral_codes (
  user_id uuid primary key references public.users(id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z0-9-]{6,24}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.users(id) on delete cascade,
  referred_user_id uuid not null unique references public.users(id) on delete cascade,
  referral_code text not null,
  referred_phone_hash text unique,
  referred_phone_last4 text,
  status text not null default 'pending' check (status in ('pending', 'qualified', 'rewarded', 'rejected')),
  verified_at timestamptz,
  paid_at timestamptz,
  qualified_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (referrer_id <> referred_user_id)
);

create index if not exists referrals_referrer_created_idx
  on public.referrals(referrer_id, created_at desc);
create index if not exists referrals_status_idx
  on public.referrals(status, created_at desc);

create table if not exists public.referral_rewards (
  id uuid primary key default gen_random_uuid(),
  referral_id uuid not null unique references public.referrals(id) on delete cascade,
  referrer_id uuid not null references public.users(id) on delete cascade,
  amount_kobo integer not null default 10000 check (amount_kobo > 0),
  status text not null default 'available' check (status in ('available', 'processing', 'pending', 'delivered', 'failed')),
  network text check (network in ('mtn', 'airtel', 'glo', 'etisalat')),
  claim_phone_hash text,
  claim_phone_last4 text,
  provider_request_id text unique,
  provider_transaction_id text,
  environment text not null default 'sandbox' check (environment in ('sandbox', 'live')),
  provider_response jsonb not null default '{}'::jsonb,
  claimed_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists referral_rewards_referrer_created_idx
  on public.referral_rewards(referrer_id, created_at desc);
create index if not exists referral_rewards_status_idx
  on public.referral_rewards(status, created_at desc);

drop trigger if exists referral_codes_set_updated_at on public.referral_codes;
create trigger referral_codes_set_updated_at
before update on public.referral_codes
for each row execute function public.set_updated_at();

drop trigger if exists referrals_set_updated_at on public.referrals;
create trigger referrals_set_updated_at
before update on public.referrals
for each row execute function public.set_updated_at();

drop trigger if exists referral_rewards_set_updated_at on public.referral_rewards;
create trigger referral_rewards_set_updated_at
before update on public.referral_rewards
for each row execute function public.set_updated_at();

alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_rewards enable row level security;

grant select on public.referral_codes to authenticated;
grant select on public.referrals to authenticated;
grant select on public.referral_rewards to authenticated;
grant all on public.referral_codes to service_role;
grant all on public.referrals to service_role;
grant all on public.referral_rewards to service_role;

drop policy if exists "referral code visible to owner or staff" on public.referral_codes;
create policy "referral code visible to owner or staff"
on public.referral_codes
for select to authenticated
using (user_id = (select auth.uid()) or public.is_staff());

drop policy if exists "referrals visible to parties or staff" on public.referrals;
create policy "referrals visible to parties or staff"
on public.referrals
for select to authenticated
using (
  referrer_id = (select auth.uid())
  or referred_user_id = (select auth.uid())
  or public.is_staff()
);

drop policy if exists "referral rewards visible to owner or staff" on public.referral_rewards;
create policy "referral rewards visible to owner or staff"
on public.referral_rewards
for select to authenticated
using (referrer_id = (select auth.uid()) or public.is_staff());
