-- Keep existing cards and purchases while allowing multiple cards per wallet.
-- Card numbers remain unique across the entire wall.
alter table global_card_wall.cards
  drop constraint if exists cards_wallet_id_key;

alter table global_card_wall.purchases
  drop constraint if exists purchases_wallet_id_key;

create index if not exists cards_wallet_id_idx
  on global_card_wall.cards (wallet_id);

create index if not exists purchases_wallet_id_idx
  on global_card_wall.purchases (wallet_id);

-- New card purchases use the prototype's fixed price in cents.
alter table global_card_wall.cards
  alter column credits set default 500;
