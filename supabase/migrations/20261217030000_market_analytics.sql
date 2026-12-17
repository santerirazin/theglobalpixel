-- Public aggregates include completed trades only. Asking prices remain in the listings table/views.
create or replace function public.get_market_analytics(p_since timestamptz, p_bucket text)
returns table (period timestamptz, average_price_cents numeric, trade_count bigint, volume_cents bigint)
language sql stable security definer set search_path = ''
as $$
  select date_trunc(case when p_bucket in ('hour', 'day', 'week', 'month') then p_bucket else 'month' end, t.created_at) as period,
         avg(t.price_cents)::numeric, count(*)::bigint, sum(t.price_cents)::bigint
  from public.trades t
  where p_since is null or t.created_at >= p_since
  group by 1 order by 1;
$$;
revoke all on function public.get_market_analytics(timestamptz, text) from public;
grant execute on function public.get_market_analytics(timestamptz, text) to anon, authenticated;

create or replace function public.get_market_price_distribution(p_since timestamptz default null)
returns table (bucket integer, lowest_price_cents integer, highest_price_cents integer, trade_count bigint, volume_cents bigint)
language sql stable security definer set search_path = ''
as $$
  with sample as (select price_cents from public.trades where p_since is null or created_at >= p_since),
  limits as (select min(price_cents) as lo, max(price_cents) as hi from sample),
  grouped as (
    select least(9, floor((s.price_cents - l.lo)::numeric / greatest(l.hi - l.lo, 1) * 10)::integer) as bin,
           min(s.price_cents)::integer as low_price, max(s.price_cents)::integer as high_price,
           count(*)::bigint as sales, sum(s.price_cents)::bigint as volume
    from sample s cross join limits l group by 1
  )
  select bin, low_price, high_price, sales, volume from grouped order by bin;
$$;
revoke all on function public.get_market_price_distribution(timestamptz) from public;
grant execute on function public.get_market_price_distribution(timestamptz) to anon, authenticated;

comment on function public.get_market_analytics(timestamptz, text) is 'Historical average executed sale price, count, and volume grouped into real transaction-time buckets. Excludes active listings by querying trades only.';
comment on function public.get_market_price_distribution(timestamptz) is 'Price histogram using actual completed trade prices only; the range is divided into ten equal-width buckets.';
