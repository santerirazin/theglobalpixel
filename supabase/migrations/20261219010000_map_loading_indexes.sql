-- Accelerate the map's ordered and coordinate-based reads for occupied pixels.
create index if not exists pixels_map_occupied_id_idx
  on public.pixels (id) where status <> 'available';
create index if not exists pixels_map_occupied_coordinates_idx
  on public.pixels (x, y) where status <> 'available';
