-- Atomic purchase of a selection of up to 100 pixels.
create table if not exists public.pixel_purchase_batches (
  idempotency_key uuid primary key,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  pixel_ids integer[] not null,
  created_at timestamptz not null default now()
);
alter table public.pixel_purchase_batches enable row level security;
revoke all on table public.pixel_purchase_batches from public, anon, authenticated;

create or replace function public.purchase_pixels(p_pixel_ids integer[], p_idempotency_key uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
  existing public.pixel_purchase_batches%rowtype;
  pixel_id integer;
  stored_ids integer[];
begin
  if actor is null then raise exception 'Authentication required'; end if;
  if p_pixel_ids is null or cardinality(p_pixel_ids) not between 2 and 100 or p_idempotency_key is null then
    raise exception 'Select between 2 and 100 pixels';
  end if;
  if exists (select 1 from unnest(p_pixel_ids) as u(id) where id is null or id not between 1 and 1000000)
     or cardinality(p_pixel_ids) <> (select count(distinct id) from unnest(p_pixel_ids) as u(id)) then
    raise exception 'Pixel selection contains invalid or duplicate IDs';
  end if;
  select array_agg(id order by id) into stored_ids from unnest(p_pixel_ids) as u(id);
  insert into public.pixel_purchase_batches(idempotency_key, buyer_id, pixel_ids)
  values (p_idempotency_key, actor, stored_ids)
  on conflict (idempotency_key) do nothing;
  if not found then
    select * into existing from public.pixel_purchase_batches where idempotency_key = p_idempotency_key;
    if existing.buyer_id <> actor or existing.pixel_ids <> stored_ids then raise exception 'Idempotency key belongs to another request'; end if;
    return cardinality(existing.pixel_ids);
  end if;
  foreach pixel_id in array stored_ids loop
    perform public.purchase_pixel(pixel_id, gen_random_uuid());
  end loop;
  return cardinality(stored_ids);
end;
$$;
revoke all on function public.purchase_pixels(integer[], uuid) from public, anon;
grant execute on function public.purchase_pixels(integer[], uuid) to authenticated;
