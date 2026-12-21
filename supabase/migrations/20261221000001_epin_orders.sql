create table if not exists public.epin_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  request_id text not null unique,
  variation_code text not null check (variation_code in ('utme-no-mock', 'utme-mock')),
  amount_kobo integer not null check (amount_kobo > 0),
  profile_code_hash text not null,
  profile_code_last4 text not null,
  phone_last4 text not null,
  status text not null default 'initiated' check (status in ('initiated', 'pending', 'delivered', 'failed', 'reversed')),
  provider_transaction_id text,
  environment text not null default 'sandbox' check (environment in ('sandbox', 'live')),
  provider_response jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists epin_orders_user_id_created_at_idx
  on public.epin_orders(user_id, created_at desc);
create index if not exists epin_orders_profile_lookup_idx
  on public.epin_orders(user_id, profile_code_hash, variation_code, status);

drop trigger if exists epin_orders_set_updated_at on public.epin_orders;
create trigger epin_orders_set_updated_at
before update on public.epin_orders
for each row execute function public.set_updated_at();

alter table public.epin_orders enable row level security;

grant select, insert, update on public.epin_orders to authenticated;
grant all on public.epin_orders to service_role;

drop policy if exists "epin orders visible to owner or staff" on public.epin_orders;
create policy "epin orders visible to owner or staff"
on public.epin_orders
for select to authenticated
using (user_id = (select auth.uid()) or public.is_staff());

drop policy if exists "owners create epin orders" on public.epin_orders;
create policy "owners create epin orders"
on public.epin_orders
for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "owners update epin orders" on public.epin_orders;
create policy "owners update epin orders"
on public.epin_orders
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
