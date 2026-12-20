-- Published content for the shared wall. Existing local cards are not imported.
create table public.published_wall_cards (
  card_number integer primary key check (card_number between 1 and 10000),
  name text not null check (char_length(name) between 1 and 80),
  information text not null default '' check (char_length(information) <= 1000),
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  links jsonb not null default '[]'::jsonb
    check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 20),
  image_data text not null,
  thumbnail_data text not null,
  purchased_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
