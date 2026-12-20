-- Data model for GLOBAL CARD WALL. The current website uses browser-local storage.
-- This migration alone does not connect the website or establish visitor ownership.
create schema global_card_wall;

create table global_card_wall.wallets (
  id uuid primary key default gen_random_uuid(),
  balance integer not null default 10000 check (balance >= 0),
  created_at timestamptz not null default now()
);

create table global_card_wall.cards (
  card_number integer primary key check (card_number between 1 and 10000),
  wallet_id uuid not null unique references global_card_wall.wallets(id),
  name text not null check (char_length(name) between 1 and 80),
  information text not null default '' check (char_length(information) <= 1000),
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  links jsonb not null default '[]'::jsonb
    check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 20),
  image bytea not null,
  thumbnail bytea not null,
  credits integer not null check (credits >= 199),
  purchased_at timestamptz not null default now()
);

create table global_card_wall.purchases (
  id bigint generated always as identity primary key,
  card_number integer not null unique references global_card_wall.cards(card_number),
  wallet_id uuid not null unique references global_card_wall.wallets(id),
  credits integer not null check (credits >= 199),
  purchased_at timestamptz not null
);

create index cards_leaderboard_idx
  on global_card_wall.cards (credits desc, purchased_at asc, card_number asc);

-- A card insertion, wallet debit and purchase record are one database transaction.
create function global_card_wall.record_purchase()
returns trigger language plpgsql as $$
begin
  update global_card_wall.wallets
     set balance = balance - new.credits
   where id = new.wallet_id and balance >= new.credits;
  if not found then
    raise exception 'Insufficient demo credits';
  end if;
  insert into global_card_wall.purchases (card_number, wallet_id, credits, purchased_at)
  values (new.card_number, new.wallet_id, new.credits, new.purchased_at);
  return new;
end;
$$;

create trigger record_card_purchase
after insert on global_card_wall.cards
for each row execute function global_card_wall.record_purchase();

-- Editing card content must not change its original purchase details.
create function global_card_wall.keep_purchase_details()
returns trigger language plpgsql as $$
begin
  if new.card_number is distinct from old.card_number
     or new.wallet_id is distinct from old.wallet_id
     or new.credits is distinct from old.credits
     or new.purchased_at is distinct from old.purchased_at then
    raise exception 'Purchase details cannot be changed';
  end if;
  return new;
end;
$$;

create trigger preserve_card_purchase
before update on global_card_wall.cards
for each row execute function global_card_wall.keep_purchase_details();
