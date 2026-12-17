-- Phase 4: atomic, demo-credit-only marketplace operations.
-- Primary pixel price and initial demo credits are configurable in settings.

insert into public.settings (key, value) values
  ('primary_pixel_price_cents', '100'::jsonb),
  ('initial_demo_credit_cents', '10000'::jsonb)
on conflict (key) do nothing;

create unique index if not exists wallet_transactions_demo_credit_once
  on public.wallet_transactions (user_id)
  where transaction_type = 'demo_credit' and reference_id is null;

create or replace function public.claim_demo_credits()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  credit_amount bigint;
  current_balance bigint;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  select coalesce((value #>> '{}')::bigint, 0) into credit_amount
  from public.settings where key = 'initial_demo_credit_cents';
  if credit_amount is null or credit_amount <= 0 then raise exception 'Demo credits are not configured'; end if;

  select demo_balance_cents into current_balance
  from public.wallets where user_id = actor for update;
  if not found then raise exception 'Wallet not found'; end if;
  if exists (select 1 from public.wallet_transactions where user_id = actor and transaction_type = 'demo_credit' and reference_id is null) then
    raise exception 'Demo credits have already been claimed';
  end if;

  update public.wallets set demo_balance_cents = demo_balance_cents + credit_amount, updated_at = now()
  where user_id = actor returning demo_balance_cents into current_balance;
  insert into public.wallet_transactions(user_id, amount_cents, transaction_type)
  values (actor, credit_amount, 'demo_credit');
  return current_balance;
end;
$$;

create or replace function public.create_pixel_listing(p_pixel_id integer, p_price_cents integer)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  listing_id uuid;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  if p_pixel_id is null or p_pixel_id not between 1 and 1000000 then raise exception 'Invalid pixel ID'; end if;
  if p_price_cents is null or p_price_cents not between 1 and 100000000 then raise exception 'Price must be between $0.01 and $1,000,000'; end if;

  perform 1 from public.pixels where id = p_pixel_id for update;
  if not found then raise exception 'Pixel not found'; end if;
  if not exists (select 1 from public.pixels where id = p_pixel_id and owner_id = actor and status = 'owned') then
    raise exception 'Only an unlisted pixel you own can be listed';
  end if;

  insert into public.listings(pixel_id, seller_id, price_cents)
  values (p_pixel_id, actor, p_price_cents) returning id into listing_id;
  update public.pixels set status = 'listed' where id = p_pixel_id;
  return listing_id;
end;
$$;

create or replace function public.cancel_pixel_listing(p_listing_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  listed_pixel integer;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  select pixel_id into listed_pixel from public.listings
  where id = p_listing_id and seller_id = actor and status = 'active';
  if not found then raise exception 'Active listing not found'; end if;
  perform 1 from public.pixels where id = listed_pixel and owner_id = actor for update;
  if not found then raise exception 'Listing ownership is inconsistent'; end if;
  perform 1 from public.listings where id = p_listing_id and seller_id = actor and status = 'active' for update;
  if not found then raise exception 'Active listing not found'; end if;
  update public.listings set status = 'cancelled', updated_at = now() where id = p_listing_id;
  update public.pixels set status = 'owned' where id = listed_pixel;
end;
$$;

create or replace function public.purchase_pixel(p_pixel_id integer, p_idempotency_key uuid)
returns public.trades
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  pixel_row public.pixels%rowtype;
  listing_row public.listings%rowtype;
  prior_trade public.trades%rowtype;
  trade_row public.trades%rowtype;
  amount bigint;
  fee bigint := 0;
  proceeds bigint := 0;
  balance bigint;
  listing_found boolean := false;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  if p_pixel_id is null or p_pixel_id not between 1 and 1000000 or p_idempotency_key is null then raise exception 'Invalid purchase request'; end if;

  select * into prior_trade from public.trades where idempotency_key = p_idempotency_key;
  if found then
    if prior_trade.buyer_id <> actor then raise exception 'Idempotency key belongs to another account'; end if;
    return prior_trade;
  end if;

  select * into pixel_row from public.pixels where id = p_pixel_id for update;
  if not found then raise exception 'Pixel not found'; end if;
  if pixel_row.status = 'available' and pixel_row.owner_id is null then
    select coalesce((value #>> '{}')::bigint, 0) into amount from public.settings where key = 'primary_pixel_price_cents';
  elsif pixel_row.status = 'listed' then
    select * into listing_row from public.listings where pixel_id = p_pixel_id and status = 'active' for update;
    listing_found := found;
    if not listing_found then raise exception 'Active listing not found'; end if;
    if listing_row.seller_id = actor then raise exception 'You cannot buy your own listing'; end if;
    amount := listing_row.price_cents;
    fee := round(amount::numeric * 3 / 100)::bigint;
    proceeds := amount - fee;
  else
    raise exception 'Pixel is not available for purchase';
  end if;
  if amount is null or amount <= 0 or amount > 100000000 then raise exception 'Pixel price is not configured correctly'; end if;

  -- Lock both accounts in one stable order so cross-sales cannot deadlock on wallets.
  perform 1 from public.wallets
  where user_id = actor or (listing_found and user_id = listing_row.seller_id)
  order by user_id for update;

  select demo_balance_cents into balance from public.wallets where user_id = actor;
  if not found then raise exception 'Wallet not found'; end if;
  if balance < amount then raise exception 'Insufficient demo credits'; end if;

  update public.wallets set demo_balance_cents = demo_balance_cents - amount, updated_at = now() where user_id = actor;
  insert into public.trades(pixel_id, buyer_id, seller_id, price_cents, fee_cents, seller_proceeds_cents, idempotency_key)
  values (p_pixel_id, actor, case when listing_found then listing_row.seller_id else null end,
          amount::integer, fee::integer, case when listing_found then proceeds::integer else amount::integer end, p_idempotency_key)
  returning * into trade_row;
  insert into public.wallet_transactions(user_id, amount_cents, transaction_type, reference_id)
  values (actor, -amount, 'purchase', trade_row.id);

  if listing_found then
    update public.wallets set demo_balance_cents = demo_balance_cents + proceeds, updated_at = now() where user_id = listing_row.seller_id;
    insert into public.wallet_transactions(user_id, amount_cents, transaction_type, reference_id)
    values (listing_row.seller_id, proceeds, 'sale', trade_row.id);
    update public.listings set status = 'sold', updated_at = now() where id = listing_row.id;
  end if;
  update public.pixels set owner_id = actor, status = 'owned' where id = p_pixel_id;
  insert into public.pixel_ownership_history(pixel_id, previous_owner_id, new_owner_id, transaction_id)
  values (p_pixel_id, pixel_row.owner_id, actor, trade_row.id);
  return trade_row;
end;
$$;

revoke all on function public.claim_demo_credits() from public, anon;
revoke all on function public.create_pixel_listing(integer, integer) from public, anon;
revoke all on function public.cancel_pixel_listing(uuid) from public, anon;
revoke all on function public.purchase_pixel(integer, uuid) from public, anon;
grant execute on function public.claim_demo_credits() to authenticated;
grant execute on function public.create_pixel_listing(integer, integer) to authenticated;
grant execute on function public.cancel_pixel_listing(uuid) to authenticated;
grant execute on function public.purchase_pixel(integer, uuid) to authenticated;
