-- Use a mid-tone slate blue for newly initialized and available pixels.
alter table public.pixels alter column color set default '#7186A2';

-- Preserve colors already chosen by owners.
update public.pixels
set color = '#7186A2'
where status = 'available' and upper(color) = '#D4DBE5';
