import {CARD_COUNT, MIN_CREDITS, START_CREDITS} from "./geometry";

export type CardLink = {label: string; url: string};
export type LocalCard = {
  id: number; name: string; information: string; country: string; links: CardLink[];
  image: Blob; thumbnail: Blob; credits: number; purchasedAt: number;
};
export type LocalPurchase = {cardId:number; credits:number; purchasedAt:number};
export type LocalWall = {balance: number; card: LocalCard | null; purchases: LocalPurchase[]};
export const EMPTY_WALL: LocalWall = {balance: START_CREDITS, card: null, purchases:[]};

function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject)=>{
    const request = indexedDB.open("global-card-wall-local", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("wall");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Local storage is unavailable."));
  });
}

export async function readWall(): Promise<LocalWall> {
  const db = await openStore();
  return new Promise((resolve, reject)=>{
    const tx = db.transaction("wall", "readonly");
    const request = tx.objectStore("wall").get("current");
    request.onsuccess = () => resolve((request.result as LocalWall | undefined) ?? EMPTY_WALL);
    request.onerror = () => reject(new Error("Could not read the local wall."));
    tx.oncomplete = () => db.close();
    tx.onabort = () => {db.close(); reject(new Error("Could not read the local wall."));};
  });
}

// A single local database transaction keeps the prototype's balance and card together.
export async function saveWallCard(card: LocalCard, editing: boolean): Promise<LocalWall> {
  const db = await openStore();
  return new Promise((resolve, reject)=>{
    const tx = db.transaction("wall", "readwrite");
    const store = tx.objectStore("wall");
    const request = store.get("current");
    let result: LocalWall | undefined;
    let problem = "";
    request.onsuccess = ()=>{
      const current = (request.result as LocalWall | undefined) ?? EMPTY_WALL;
      if (!Number.isInteger(card.id) || card.id < 1 || card.id > CARD_COUNT) problem = "Invalid card number.";
      else if (editing && current.card?.id !== card.id) problem = "This local card could not be found.";
      else if (!editing && current.card) problem = "This browser already has a card.";
      else if (!editing && (!Number.isSafeInteger(card.credits) || card.credits < MIN_CREDITS || card.credits > current.balance)) problem = "Insufficient or invalid demo credits.";
      else {
        const saved = editing && current.card ? {...card, credits:current.card.credits, purchasedAt:current.card.purchasedAt} : card;
        const purchases=current.purchases ?? (current.card?[{cardId:current.card.id,credits:current.card.credits,purchasedAt:current.card.purchasedAt}]:[]);
        result = {balance: editing ? current.balance : current.balance-card.credits, card:saved,
          purchases:editing?purchases:[...purchases,{cardId:saved.id,credits:saved.credits,purchasedAt:saved.purchasedAt}]};
        store.put(result, "current");
        return;
      }
      tx.abort();
    };
    tx.oncomplete = () => {db.close(); if (result) resolve(result); else reject(new Error("Could not save the card."));};
    tx.onabort = () => {db.close(); reject(new Error(problem || "Could not save the card."));};
    tx.onerror = () => {};
  });
}
