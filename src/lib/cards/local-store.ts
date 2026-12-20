import {CARD_COUNT, START_CREDITS} from "./geometry";
import {normalizeWall, updateWall, type LocalCard, type LocalWall} from "./wall-state";
export type {CardLink, LocalCard, LocalPurchase, LocalWall} from "./wall-state";
export const EMPTY_WALL: LocalWall = normalizeWall(undefined,START_CREDITS);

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
    request.onsuccess = () => resolve(normalizeWall(request.result,START_CREDITS));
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
      const current=normalizeWall(request.result,START_CREDITS);
      try {
        result=updateWall(current,card,editing,{count:CARD_COUNT});
        store.put(result, "current");
        return;
      } catch(error) {
        problem=error instanceof Error?error.message:"Could not save the card.";
      }
      tx.abort();
    };
    tx.oncomplete = () => {db.close(); if (result) resolve(result); else reject(new Error("Could not save the card."));};
    tx.onabort = () => {db.close(); reject(new Error(problem || "Could not save the card."));};
    tx.onerror = () => {};
  });
}
