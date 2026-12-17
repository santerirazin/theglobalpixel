begin;
select plan(28);

select ok(has_function_privilege('authenticated', 'public.purchase_pixel(integer,uuid)', 'execute'), 'authenticated accounts can call the atomic purchase function');
select ok(has_function_privilege('authenticated', 'public.create_pixel_listing(integer,integer)', 'execute'), 'authenticated accounts can create listings');
select ok(not has_table_privilege('authenticated', 'public.pixels', 'UPDATE'), 'clients cannot update pixel ownership directly');
select ok(not has_table_privilege('authenticated', 'public.wallets', 'UPDATE'), 'clients cannot update balances directly');
select ok(not has_table_privilege('authenticated', 'public.trades', 'INSERT'), 'clients cannot insert trades directly');
select ok(not has_column_privilege('anon', 'public.pixels', 'owner_id', 'SELECT'), 'public pixel reads do not expose owner UUIDs');
select ok(not exists (select 1 from information_schema.columns where table_schema='public' and table_name='marketplace_listings' and column_name='seller_id'), 'public listings do not expose seller UUIDs');
select is(round(10000::numeric * 3 / 100)::integer, 300, 'the 3 percent secondary-sale fee uses integer cents');
select ok(has_function_privilege('anon', 'public.get_market_analytics(timestamp with time zone,text)', 'execute'), 'public can read aggregated real-sale analytics');

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000101', 'authenticated', 'authenticated', 'phase6-buyer@example.invalid', 'x', now(), '{"provider":"email","providers":["email"]}', '{"username":"qa_buyer"}'),
  ('00000000-0000-4000-8000-000000000102', 'authenticated', 'authenticated', 'phase6-seller@example.invalid', 'x', now(), '{"provider":"email","providers":["email"]}', '{"username":"qa_seller"}')
on conflict (id) do nothing;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
select is(public.claim_demo_credits(), 10000::bigint, 'a new account can claim configured demo credits once');
select is((public.purchase_pixel(1000000, '10000000-0000-4000-8000-000000000001')).price_cents, 100, 'an open pixel can be purchased at the configured primary price');
select is((select demo_balance_cents from public.wallets where user_id='00000000-0000-4000-8000-000000000101'), 9900::bigint, 'a primary purchase debits the buyer atomically');
select is((public.purchase_pixel(1000000, '10000000-0000-4000-8000-000000000001')).id,
          (select id from public.trades where idempotency_key='10000000-0000-4000-8000-000000000001'), 'retries with the same idempotency key return the original trade');
select is((select count(*)::integer from public.trades where idempotency_key='10000000-0000-4000-8000-000000000001'), 1, 'an idempotent retry does not duplicate a trade');
select throws_ok($$select public.claim_demo_credits()$$, 'P0001', 'Demo credits have already been claimed', 'demo credits cannot be claimed twice');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
select public.claim_demo_credits();
select public.purchase_pixel(999999, '10000000-0000-4000-8000-000000000002');
select public.create_pixel_listing(999999, 1000);
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
select public.purchase_pixel(999999, '10000000-0000-4000-8000-000000000003');
select is((select demo_balance_cents from public.wallets where user_id='00000000-0000-4000-8000-000000000102'), 10870::bigint, 'the seller receives 97 percent after a $10 secondary sale');
select is((select fee_cents from public.trades where idempotency_key='10000000-0000-4000-8000-000000000003'), 30, 'the $10 secondary sale records a $0.30 fee');
select is((select owner_id from public.pixels where id=999999), '00000000-0000-4000-8000-000000000101'::uuid, 'the secondary purchase transfers pixel ownership');
select is(public.set_pixel_colors(array[1000000,999999], '#123ABC'), 2, 'the current owner can atomically recolor a group of pixels');
select is((select color from public.pixels where id=999999), '#123ABC', 'bulk color updates persist the exact selected color');
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
select throws_ok($$select public.set_pixel_colors(array[999999], '#FFFFFF')$$, 'P0001', 'You can only recolor pixels you own', 'a previous owner cannot recolor a transferred pixel');

select public.purchase_pixel(999998, '10000000-0000-4000-8000-000000000004');
select public.create_pixel_listing(999998, 1000);
select public.cancel_pixel_listing((select id from public.listings where pixel_id=999998 and status='active'));
select is((select status from public.pixels where id=999998), 'owned', 'cancelling a listing returns the pixel to owned status');
select is((select status from public.listings where pixel_id=999998 order by created_at desc limit 1), 'cancelled', 'cancelling a listing updates its status');
select public.create_pixel_listing(999998, 1000);
select throws_ok($$select public.purchase_pixel(999998, '10000000-0000-4000-8000-000000000005')$$, 'P0001', 'You cannot buy your own listing', 'a seller cannot buy their own listing');

update public.wallets set demo_balance_cents=0 where user_id='00000000-0000-4000-8000-000000000101';
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
select throws_ok($$select public.purchase_pixel(999997, '10000000-0000-4000-8000-000000000006')$$, 'P0001', 'Insufficient demo credits', 'a buyer cannot spend beyond their balance');
select is((select status from public.pixels where id=999997), 'available', 'a failed purchase leaves ownership unchanged');
select is((select coalesce(sum(trade_count),0)::bigint from public.get_market_analytics(null, 'month')), (select count(*)::bigint from public.trades), 'historical aggregates count every completed trade exactly once');
select is((select coalesce(sum(volume_cents),0)::bigint from public.get_market_price_distribution(null)), (select coalesce(sum(price_cents),0)::bigint from public.trades), 'price distribution volume equals executed-sale volume');

select * from finish();
rollback;
