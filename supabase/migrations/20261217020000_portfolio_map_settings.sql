-- Phase 5 foundation: persistent pixel color, recent update timestamps, and private preferences.

alter table public.pixels
  add column if not exists color text not null default '#D4DBE5',
  add column if not exists updated_at timestamptz not null default now();
alter table public.pixels drop constraint if exists pixels_color_format;
alter table public.pixels add constraint pixels_color_format check (color ~ '^#[0-9A-Fa-f]{6}$');
create index if not exists pixels_owner_status_idx on public.pixels (owner_id, status) where owner_id is not null;
create index if not exists pixels_updated_idx on public.pixels (updated_at desc) where status <> 'available';

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists pixels_touch_updated_at on public.pixels;
create trigger pixels_touch_updated_at before update on public.pixels
  for each row execute procedure public.touch_updated_at();

create table if not exists public.user_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'system' check (theme in ('system', 'dark', 'light')),
  notifications_enabled boolean not null default true,
  tutorial_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.user_settings enable row level security;
drop policy if exists user_settings_owner_read on public.user_settings;
create policy user_settings_owner_read on public.user_settings for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists user_settings_owner_insert on public.user_settings;
create policy user_settings_owner_insert on public.user_settings for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists user_settings_owner_update on public.user_settings;
create policy user_settings_owner_update on public.user_settings for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on table public.user_settings from public, anon, authenticated;
grant select, insert, update on table public.user_settings to authenticated;
drop trigger if exists user_settings_touch_updated_at on public.user_settings;
create trigger user_settings_touch_updated_at before update on public.user_settings
  for each row execute procedure public.touch_updated_at();

create or replace function public.set_pixel_colors(p_pixel_ids integer[], p_color text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  changed integer;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  if p_pixel_ids is null or cardinality(p_pixel_ids) not between 1 and 100 then raise exception 'Select between 1 and 100 pixels'; end if;
  if p_color is null or p_color !~ '^#[0-9A-Fa-f]{6}$' then raise exception 'Color must be a six-digit hexadecimal value'; end if;

  update public.pixels
  set color = upper(p_color), updated_at = now()
  where id = any(p_pixel_ids) and owner_id = actor and status in ('owned', 'listed');
  get diagnostics changed = row_count;
  if changed <> cardinality(array(select distinct unnest(p_pixel_ids))) then
    raise exception 'You can only recolor pixels you own';
  end if;
  return changed;
end;
$$;

revoke all on function public.set_pixel_colors(integer[], text) from public, anon;
grant execute on function public.set_pixel_colors(integer[], text) to authenticated;

create or replace function public.market_summary()
returns table (
  completed_trades bigint,
  total_volume_cents bigint,
  average_sale_cents numeric,
  latest_sale_cents integer,
  active_listings bigint,
  lowest_asking_cents integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select count(t.id), coalesce(sum(t.price_cents), 0)::bigint, avg(t.price_cents)::numeric,
         (select price_cents from public.trades order by created_at desc limit 1),
         (select count(*) from public.listings where status = 'active'),
         (select min(price_cents) from public.listings where status = 'active')
  from public.trades t;
$$;
revoke all on function public.market_summary() from public;
grant execute on function public.market_summary() to anon, authenticated;

create or replace function public.portfolio_summary()
returns table (
  owned_pixels bigint,
  total_purchase_cost_cents bigint,
  current_listings bigint,
  demo_balance_cents bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.pixels where owner_id = auth.uid()),
    coalesce((select sum(price_cents) from public.trades where buyer_id = auth.uid()), 0)::bigint,
    (select count(*) from public.listings where seller_id = auth.uid() and status = 'active'),
    coalesce((select demo_balance_cents from public.wallets where user_id = auth.uid()), 0)::bigint
  where auth.uid() is not null;
$$;
revoke all on function public.portfolio_summary() from public, anon;
grant execute on function public.portfolio_summary() to authenticated;

-- Preserve pseudonymous transaction history while removing the account and personally identifying profile.
alter table public.pixels drop constraint if exists pixels_owner_id_fkey;
alter table public.listings drop constraint if exists listings_seller_id_fkey;
alter table public.listings alter column seller_id drop not null;
alter table public.trades drop constraint if exists trades_buyer_id_fkey;
alter table public.trades drop constraint if exists trades_seller_id_fkey;
alter table public.wallet_transactions drop constraint if exists wallet_transactions_user_id_fkey;
alter table public.pixel_ownership_history drop constraint if exists pixel_ownership_history_previous_owner_id_fkey;
alter table public.pixel_ownership_history drop constraint if exists pixel_ownership_history_new_owner_id_fkey;

create or replace function public.delete_current_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare actor uuid := auth.uid();
begin
  if actor is null then raise exception 'Authentication required'; end if;
  update public.listings set status = 'cancelled', seller_id = null, updated_at = now()
    where seller_id = actor and status = 'active';
  update public.pixels set status = 'available', owner_id = null, color = '#D4DBE5', updated_at = now()
    where owner_id = actor;
  delete from auth.users where id = actor;
  if not found then raise exception 'Account could not be deleted'; end if;
end;
$$;
revoke all on function public.delete_current_account() from public, anon;
grant execute on function public.delete_current_account() to authenticated;

-- Safe public projections keep account UUIDs out of public market feeds.
create or replace view public.public_profiles as
  select username, avatar_url, created_at from public.profiles;
create or replace view public.marketplace_listings as
  select l.id, l.pixel_id, p.x, p.y, p.color, l.price_cents, l.created_at, pr.username
  from public.listings l join public.pixels p on p.id = l.pixel_id
  join public.profiles pr on pr.id = l.seller_id where l.status = 'active';
create or replace view public.public_market_activity as
  select id, pixel_id, price_cents, fee_cents, created_at,
         case when seller_id is null then 'initial' else 'secondary' end as sale_type
  from public.trades;
create or replace view public.public_pixel_history as
  select id, pixel_id, created_at from public.pixel_ownership_history;

revoke all on public.public_profiles, public.marketplace_listings, public.public_market_activity, public.public_pixel_history from public;
grant select on public.public_profiles, public.marketplace_listings, public.public_market_activity, public.public_pixel_history to anon, authenticated;

drop policy if exists profiles_public_read on public.profiles;
drop policy if exists profiles_owner_read on public.profiles;
create policy profiles_owner_read on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists listings_public_read on public.listings;
drop policy if exists trades_public_read on public.trades;
drop policy if exists ownership_history_public_read on public.pixel_ownership_history;
revoke all on table public.profiles, public.pixels, public.listings, public.trades, public.pixel_ownership_history from anon, authenticated;
grant select (id, x, y, status, color, created_at, updated_at) on public.pixels to anon, authenticated;
grant select (id, username, avatar_url, created_at) on public.profiles to authenticated;
grant update (username, avatar_url) on public.profiles to authenticated;

create or replace function public.get_pixel_detail(p_pixel_id integer)
returns table (pixel_id integer, x integer, y integer, status text, color text, owner_username text,
  is_mine boolean, asking_price_cents integer, primary_price_cents integer, ownership_changes bigint)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.x, p.y, p.status, p.color, pr.username, coalesce(p.owner_id = auth.uid(), false), l.price_cents,
    case when p.status = 'available' then (select (s.value #>> '{}')::integer from public.settings s where s.key = 'primary_pixel_price_cents') else null end,
    (select count(*) from public.pixel_ownership_history h where h.pixel_id = p.id)
  from public.pixels p left join public.profiles pr on pr.id = p.owner_id
  left join public.listings l on l.pixel_id = p.id and l.status = 'active'
  where p.id = p_pixel_id;
$$;

create or replace function public.get_map_pixels(p_min_x integer, p_max_x integer, p_min_y integer, p_max_y integer, p_filter text default 'all')
returns table (id integer, x integer, y integer, status text, color text, asking_price_cents integer)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.x, p.y, p.status, p.color, l.price_cents
  from public.pixels p left join public.listings l on l.pixel_id = p.id and l.status = 'active'
  where p.x between greatest(0, p_min_x) and least(999, p_max_x)
    and p.y between greatest(0, p_min_y) and least(999, p_max_y)
    and case p_filter
      when 'all' then p.status <> 'available'
      when 'mine' then auth.uid() is not null and p.owner_id = auth.uid()
      when 'listed' then p.status = 'listed'
      when 'recently-sold' then p.id in (select t.pixel_id from public.trades t order by t.created_at desc limit 200)
      when 'recently-updated' then p.status <> 'available' and p.updated_at >= now() - interval '7 days'
      when 'unowned' then p.status = 'available'
      else false
    end
  order by p.id limit 5000;
$$;

create or replace function public.my_owned_pixels()
returns table (id integer, x integer, y integer, status text, color text, updated_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select id, x, y, status, color, updated_at from public.pixels where owner_id = auth.uid() order by updated_at desc limit 5000; $$;

create or replace function public.my_active_listings()
returns table (id uuid, pixel_id integer, price_cents integer, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select id, pixel_id, price_cents, created_at from public.listings where seller_id = auth.uid() and status = 'active' order by created_at desc; $$;

create or replace function public.my_market_activity()
returns table (trade_id uuid, pixel_id integer, side text, price_cents integer, fee_cents integer, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select id, pixel_id, case when buyer_id = auth.uid() then 'purchase' else 'sale' end, price_cents, fee_cents, created_at
  from public.trades where buyer_id = auth.uid() or seller_id = auth.uid() order by created_at desc limit 1000; $$;

create or replace function public.my_pixel_history()
returns table (id bigint, pixel_id integer, direction text, previous_owner_exists boolean, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$ select id, pixel_id, case when new_owner_id = auth.uid() then 'received' else 'transferred' end,
  previous_owner_id is not null, created_at from public.pixel_ownership_history
  where new_owner_id = auth.uid() or previous_owner_id = auth.uid() order by created_at desc limit 1000; $$;

revoke all on function public.get_pixel_detail(integer), public.get_map_pixels(integer, integer, integer, integer, text), public.my_owned_pixels(), public.my_active_listings(), public.my_market_activity(), public.my_pixel_history() from public;
grant execute on function public.get_pixel_detail(integer), public.get_map_pixels(integer, integer, integer, integer, text) to anon, authenticated;
grant execute on function public.my_owned_pixels(), public.my_active_listings(), public.my_market_activity(), public.my_pixel_history() to authenticated;
