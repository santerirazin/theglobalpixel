-- Fixed-price bundles for adjacent pixels, sold in one atomic transfer.
create table if not exists public.pixel_bundles (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete restrict,
  price_cents integer not null check (price_cents > 0),
  status text not null default 'active' check (status in ('active','cancelled','sold')),
  idempotency_key uuid unique,
  buyer_id uuid references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.pixel_bundle_items (
  bundle_id uuid not null references public.pixel_bundles(id) on delete restrict,
  pixel_id integer not null references public.pixels(id) on delete restrict,
  primary key (bundle_id, pixel_id)
);
alter table public.pixel_bundles enable row level security;
alter table public.pixel_bundle_items enable row level security;
revoke all on table public.pixel_bundles, public.pixel_bundle_items from public, anon, authenticated;
create policy pixel_bundles_active_read on public.pixel_bundles for select to anon, authenticated using (status = 'active' or seller_id = (select auth.uid()));
create policy pixel_bundle_items_read on public.pixel_bundle_items for select to anon, authenticated using (exists(select 1 from public.pixel_bundles b where b.id=bundle_id and (b.status='active' or b.seller_id=(select auth.uid()))));

create index if not exists pixel_bundles_active_price_idx on public.pixel_bundles(price_cents,created_at desc) where status='active';

create or replace function public.create_pixel_bundle_listing(p_pixel_ids integer[], p_price_cents integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); bundle_id uuid; pixel_count integer; min_x integer; max_x integer; min_y integer; max_y integer;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 if p_pixel_ids is null or cardinality(p_pixel_ids) not between 2 and 100 or p_price_cents is null or p_price_cents < 1 then raise exception 'Choose 2–100 pixels and enter a positive total price'; end if;
 if cardinality(p_pixel_ids) <> (select count(distinct id) from unnest(p_pixel_ids) u(id)) then raise exception 'Pixel selection contains duplicates'; end if;
 select count(*),min(x),max(x),min(y),max(y) into pixel_count,min_x,max_x,min_y,max_y from public.pixels where id=any(p_pixel_ids);
 if pixel_count <> cardinality(p_pixel_ids) or pixel_count <> (max_x-min_x+1)*(max_y-min_y+1) then raise exception 'Bundle must be a complete adjacent rectangle of pixels'; end if;
 perform 1 from public.pixels where id=any(p_pixel_ids) order by id for update;
 if exists(select 1 from public.pixels p where p.id=any(p_pixel_ids) and (p.owner_id<>actor or p.status<>'owned')) then raise exception 'Every bundle pixel must be owned by you and not listed'; end if;
 if exists(select 1 from public.listings l where l.pixel_id=any(p_pixel_ids) and l.status='active') or exists(select 1 from public.pixel_bundle_items i join public.pixel_bundles b on b.id=i.bundle_id where i.pixel_id=any(p_pixel_ids) and b.status='active') then raise exception 'A selected pixel is already listed'; end if;
 insert into public.pixel_bundles(seller_id,price_cents) values(actor,p_price_cents) returning id into bundle_id;
 insert into public.pixel_bundle_items(bundle_id,pixel_id) select bundle_id,id from unnest(p_pixel_ids) u(id);
 update public.pixels set status='listed' where id=any(p_pixel_ids);
 return bundle_id;
end; $$;

create or replace function public.cancel_pixel_bundle_listing(p_bundle_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); bundle_row public.pixel_bundles%rowtype;
begin
 select * into bundle_row from public.pixel_bundles where id=p_bundle_id for update;
 if not found or bundle_row.seller_id<>actor or bundle_row.status<>'active' then raise exception 'Active bundle not found'; end if;
 update public.pixel_bundles set status='cancelled',updated_at=now() where id=p_bundle_id;
 update public.pixels p set status='owned' from public.pixel_bundle_items i where i.bundle_id=p_bundle_id and p.id=i.pixel_id and p.owner_id=actor;
end; $$;

create or replace function public.purchase_pixel_bundle(p_bundle_id uuid,p_idempotency_key uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare actor uuid := (select auth.uid()); b public.pixel_bundles%rowtype; ids integer[]; n integer; total_fee bigint; fee_share bigint; remainder integer; fee_remainder integer; price_share integer; pid integer; pixel_row public.pixels%rowtype; trade_row public.trades%rowtype; balance bigint;
begin
 if actor is null then raise exception 'Authentication required'; end if;
 select * into b from public.pixel_bundles where id=p_bundle_id for update;
 if not found then raise exception 'Bundle not found'; end if;
 if b.idempotency_key=p_idempotency_key and b.buyer_id=actor then return (select count(*)::integer from public.pixel_bundle_items where bundle_id=p_bundle_id); end if;
 if b.status<>'active' then raise exception 'Bundle is no longer available'; end if;
 if b.seller_id=actor then raise exception 'You cannot buy your own bundle'; end if;
 if p_idempotency_key is null then raise exception 'Invalid purchase request'; end if;
 select array_agg(pixel_id order by pixel_id),count(*) into ids,n from public.pixel_bundle_items where bundle_id=p_bundle_id;
 if n not between 2 and 100 then raise exception 'Bundle contents are unavailable'; end if;
 perform 1 from public.pixels where id=any(ids) order by id for update;
 perform 1 from public.wallets where user_id in (actor,b.seller_id) order by user_id for update;
 select demo_balance_cents into balance from public.wallets where user_id=actor;
 if balance is null or balance<b.price_cents then raise exception 'Insufficient demo credits'; end if;
 total_fee:=round(b.price_cents::numeric*3/100)::bigint; fee_remainder:=total_fee % n; remainder:=b.price_cents % n;
 update public.wallets set demo_balance_cents=demo_balance_cents-b.price_cents,updated_at=now() where user_id=actor;
 for pid in select unnest(ids) order by 1 loop
   select * into pixel_row from public.pixels where id=pid for update;
   if pixel_row.status<>'listed' or pixel_row.owner_id<>b.seller_id then raise exception 'Bundle ownership changed'; end if;
   price_share:=b.price_cents/n + case when remainder>0 then 1 else 0 end;
   if remainder>0 then remainder:=remainder-1; end if;
   fee_share:=round(b.price_cents::numeric*3/100)::bigint/n;
   if fee_remainder>0 then fee_share:=fee_share+1; fee_remainder:=fee_remainder-1; end if;
   insert into public.trades(pixel_id,buyer_id,seller_id,price_cents,fee_cents,seller_proceeds_cents,idempotency_key)
   values(pid,actor,b.seller_id,price_share::integer,fee_share::integer,(price_share-fee_share)::integer,gen_random_uuid()) returning * into trade_row;
   insert into public.wallet_transactions(user_id,amount_cents,transaction_type,reference_id) values(actor,-price_share,'purchase',trade_row.id);
   insert into public.wallet_transactions(user_id,amount_cents,transaction_type,reference_id) values(b.seller_id,price_share-fee_share,'sale',trade_row.id);
   update public.pixels set owner_id=actor,status='owned' where id=pid;
   insert into public.pixel_ownership_history(pixel_id,previous_owner_id,new_owner_id,transaction_id) values(pid,b.seller_id,actor,trade_row.id);
 end loop;
 update public.wallets set demo_balance_cents=demo_balance_cents+b.price_cents-round(b.price_cents::numeric*3/100),updated_at=now() where user_id=b.seller_id;
 update public.pixel_bundles set status='sold',buyer_id=actor,idempotency_key=p_idempotency_key,updated_at=now() where id=p_bundle_id;
 return n;
end; $$;

create or replace function public.get_active_pixel_bundles()
returns table(id uuid,is_mine boolean,username text,pixel_ids integer[],price_cents integer,created_at timestamptz)
language sql stable security definer set search_path = '' as $$
 select b.id,(b.seller_id=(select auth.uid())),p.username,array_agg(i.pixel_id order by i.pixel_id),b.price_cents,b.created_at
 from public.pixel_bundles b join public.profiles p on p.id=b.seller_id join public.pixel_bundle_items i on i.bundle_id=b.id
 where b.status='active' group by b.id,p.username order by b.created_at desc;
$$;
revoke all on function public.create_pixel_bundle_listing(integer[],integer) from public,anon;
revoke all on function public.cancel_pixel_bundle_listing(uuid) from public,anon;
revoke all on function public.purchase_pixel_bundle(uuid,uuid) from public,anon;
revoke all on function public.get_active_pixel_bundles() from public;
grant execute on function public.create_pixel_bundle_listing(integer[],integer) to authenticated;
grant execute on function public.cancel_pixel_bundle_listing(uuid) to authenticated;
grant execute on function public.purchase_pixel_bundle(uuid,uuid) to authenticated;
grant execute on function public.get_active_pixel_bundles() to anon,authenticated;
