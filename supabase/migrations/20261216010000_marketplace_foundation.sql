-- The Global Pixel foundation: a finite 1000 × 1000 universe, profiles,
-- wallets, listings and immutable market history. All 1,000,000 pixels are
-- initially available; no transactions or balances are fabricated.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  avatar_url text,
  created_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_avatar_url_format check (avatar_url is null or avatar_url ~ '^https?://')
);

create table if not exists public.pixels (
  id integer primary key,
  x integer not null,
  y integer not null,
  status text not null default 'available',
  owner_id uuid references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint pixels_id_range check (id between 1 and 1000000),
  constraint pixels_x_range check (x between 0 and 999),
  constraint pixels_y_range check (y between 0 and 999),
  constraint pixels_coordinate_unique unique (x, y),
  constraint pixels_id_matches_coordinate check (id = y * 1000 + x + 1),
  constraint pixels_status_valid check (status in ('available', 'owned', 'listed')),
  constraint pixels_owner_status_consistent check (
    (status = 'available' and owner_id is null) or
    (status in ('owned', 'listed') and owner_id is not null)
  )
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  pixel_id integer not null references public.pixels (id) on delete restrict,
  seller_id uuid not null references public.profiles (id) on delete restrict,
  price_cents integer not null check (price_cents > 0),
  status text not null default 'active' check (status in ('active', 'cancelled', 'sold')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists listings_one_active_per_pixel
  on public.listings (pixel_id) where status = 'active';
create index if not exists listings_active_price_idx
  on public.listings (price_cents, created_at desc) where status = 'active';
create index if not exists listings_seller_status_idx on public.listings (seller_id, status);

create table if not exists public.trades (
  id uuid primary key default gen_random_uuid(),
  pixel_id integer not null references public.pixels (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  seller_id uuid references public.profiles (id) on delete restrict,
  price_cents integer not null check (price_cents > 0),
  fee_cents integer not null default 0 check (fee_cents >= 0),
  seller_proceeds_cents integer not null check (seller_proceeds_cents >= 0),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now(),
  constraint trades_no_self_purchase check (seller_id is null or seller_id <> buyer_id),
  constraint trades_amounts_reconcile check (price_cents = fee_cents + seller_proceeds_cents)
);
create index if not exists trades_created_at_idx on public.trades (created_at desc);
create index if not exists trades_pixel_created_idx on public.trades (pixel_id, created_at desc);

create table if not exists public.wallets (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  demo_balance_cents bigint not null default 0 check (demo_balance_cents >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  amount_cents bigint not null check (amount_cents <> 0),
  transaction_type text not null check (transaction_type in ('demo_credit', 'purchase', 'sale', 'fee', 'adjustment')),
  reference_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists wallet_transactions_user_created_idx
  on public.wallet_transactions (user_id, created_at desc);

create table if not exists public.pixel_ownership_history (
  id bigint generated always as identity primary key,
  pixel_id integer not null references public.pixels (id) on delete restrict,
  previous_owner_id uuid references public.profiles (id) on delete restrict,
  new_owner_id uuid not null references public.profiles (id) on delete restrict,
  transaction_id uuid not null references public.trades (id) on delete restrict,
  created_at timestamptz not null default now()
);
create index if not exists ownership_history_pixel_created_idx
  on public.pixel_ownership_history (pixel_id, created_at desc);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
  fallback_username text;
begin
  requested_username := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'username', ''), '[^a-zA-Z0-9_]', '', 'g'));
  if requested_username !~ '^[a-z0-9_]{3,24}$' then
    requested_username := 'pixel_' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;

  fallback_username := 'pixel_' || substr(replace(new.id::text, '-', ''), 1, 12);
  begin
    insert into public.profiles (id, username)
    values (new.id, requested_username);
  exception when unique_violation then
    insert into public.profiles (id, username)
    values (new.id, fallback_username);
  end;

  insert into public.wallets (user_id, demo_balance_cents)
  values (new.id, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

insert into public.settings (key, value) values
  ('universe_size', '1000000'::jsonb),
  ('grid_width', '1000'::jsonb),
  ('grid_height', '1000'::jsonb),
  ('all_pixels_open_for_purchase', 'true'::jsonb)
on conflict (key) do update set value = excluded.value, updated_at = now();

insert into public.pixels (id, x, y, status)
select y * 1000 + x + 1, x, y, 'available'
from generate_series(0, 999) as ys(y)
cross join generate_series(0, 999) as xs(x)
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.pixels enable row level security;
alter table public.listings enable row level security;
alter table public.trades enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.pixel_ownership_history enable row level security;
alter table public.settings enable row level security;

drop policy if exists profiles_public_read on public.profiles;
create policy profiles_public_read on public.profiles for select to anon, authenticated using (true);
drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists pixels_public_read on public.pixels;
create policy pixels_public_read on public.pixels for select to anon, authenticated using (true);

drop policy if exists listings_public_read on public.listings;
create policy listings_public_read on public.listings for select to anon, authenticated
  using (status = 'active' or seller_id = (select auth.uid()));

drop policy if exists trades_public_read on public.trades;
create policy trades_public_read on public.trades for select to anon, authenticated using (true);

drop policy if exists wallets_owner_read on public.wallets;
create policy wallets_owner_read on public.wallets for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists wallet_transactions_owner_read on public.wallet_transactions;
create policy wallet_transactions_owner_read on public.wallet_transactions for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists ownership_history_public_read on public.pixel_ownership_history;
create policy ownership_history_public_read on public.pixel_ownership_history for select to anon, authenticated using (true);

drop policy if exists settings_public_read on public.settings;
create policy settings_public_read on public.settings for select to anon, authenticated using (true);

grant usage on schema public to anon, authenticated;
revoke all on table public.profiles, public.pixels, public.listings, public.trades,
  public.wallets, public.wallet_transactions, public.pixel_ownership_history,
  public.settings from public, anon, authenticated;

grant select on table public.profiles, public.pixels, public.listings, public.trades,
  public.pixel_ownership_history, public.settings to anon, authenticated;
grant select on table public.wallets, public.wallet_transactions to authenticated;
grant update (username, avatar_url) on table public.profiles to authenticated;
