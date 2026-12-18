-- Retire bundle sales while retaining historical bundle records.
begin;
update public.pixels p
set status = 'owned'
from public.pixel_bundle_items i
join public.pixel_bundles b on b.id = i.bundle_id
where p.id = i.pixel_id
  and b.status = 'active'
  and p.owner_id = b.seller_id
  and p.status = 'listed'
  and not exists (select 1 from public.listings l where l.pixel_id = p.id and l.status = 'active');
update public.pixel_bundles set status = 'cancelled', updated_at = now() where status = 'active';
drop function if exists public.create_pixel_bundle_listing(integer[], integer);
drop function if exists public.purchase_pixel_bundle(uuid, uuid);
drop function if exists public.cancel_pixel_bundle_listing(uuid);
drop function if exists public.get_active_pixel_bundles();
commit;
