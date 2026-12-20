export type CardLink = {label:string; url:string};
export type LocalCard = {
  id:number; name:string; information:string; country:string; links:CardLink[];
  image:Blob; thumbnail:Blob; credits:number; purchasedAt:number;
};
export type LocalPurchase = {cardId:number; credits:number; purchasedAt:number};
export type LocalEdit = {cardId:number; feeCents:number; editedAt:number};
export type LocalWall = {balance:number; cards:LocalCard[]; purchases:LocalPurchase[]; edits?:LocalEdit[]};
type StoredWall = Partial<LocalWall> & {card?:LocalCard|null};
export const CARD_PRICE_CENTS = 500;
export const EDIT_PRICE_CENTS = 100;

// Preserve existing browser records, including records from the earlier single-card format.
export function normalizeWall(stored:StoredWall|undefined,startingBalance:number):LocalWall {
  const cards=stored?.cards ?? (stored?.card?[stored.card]:[]);
  return {
    balance:stored?.balance ?? startingBalance,
    cards,
    purchases:stored?.purchases ?? cards.map(c=>({cardId:c.id,credits:c.credits,purchasedAt:c.purchasedAt})),
    edits:stored?.edits ?? []
  };
}

export function updateWall(current:LocalWall,card:LocalCard,editing:boolean,limits:{count:number}):LocalWall {
  if(!Number.isInteger(card.id)||card.id<1||card.id>limits.count)throw new Error("Invalid card number.");
  const existing=current.cards.find(c=>c.id===card.id);
  if(editing) {
    if(!existing)throw new Error("This local card could not be found.");
    const updated={...card,credits:existing.credits,purchasedAt:existing.purchasedAt};
    return {...current,cards:current.cards.map(c=>c.id===card.id?updated:c),
      edits:[...(current.edits??[]),{cardId:card.id,feeCents:EDIT_PRICE_CENTS,editedAt:Date.now()}]};
  }
  if(existing)throw new Error("This card is already purchased.");
  const purchased={...card,credits:CARD_PRICE_CENTS};
  return {...current,cards:[...current.cards,purchased],
    purchases:[...current.purchases,{cardId:card.id,credits:CARD_PRICE_CENTS,purchasedAt:card.purchasedAt}]};
}
