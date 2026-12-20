import test from "node:test";
import assert from "node:assert/strict";
import {topCards} from "../src/lib/cards/ranking.ts";

test("top ten uses spending, purchase time and card number without changing input",()=>{
  const cards=Array.from({length:12},(_,i)=>({id:i+1,credits:199,purchasedAt:100}));
  cards[11]={id:12,credits:500,purchasedAt:200};
  cards[10]={id:11,credits:199,purchasedAt:50};
  const ranked=topCards(cards);
  assert.equal(ranked.length,10);
  assert.deepEqual(ranked.slice(0,3).map(c=>c.id),[12,11,1]);
  assert.equal(cards[0].id,1);
});
