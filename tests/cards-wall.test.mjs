import test from "node:test";
import assert from "node:assert/strict";
import {CARD_COUNT, cardIdsForRows, parseCardAmount, rankPayments} from "../src/lib/cards/wall.ts";

test("the complete wall has exactly 10,000 unique consecutive IDs", () => {
  const ids = cardIdsForRows(0, Math.ceil(CARD_COUNT / 7) - 1, 7);
  assert.equal(ids.length, 10_000);
  assert.equal(new Set(ids).size, 10_000);
  assert.equal(ids[0], 1);
  assert.equal(ids.at(-1), 10_000);
  assert.deepEqual(cardIdsForRows(1, 2, 3), [4, 5, 6, 7, 8, 9]);
  assert.deepEqual(cardIdsForRows(0, 1, 0), []);
});

test("card amounts use cents and respect the minimum", () => {
  assert.equal(parseCardAmount("1.99"), 199);
  assert.equal(parseCardAmount("25"), 2500);
  assert.equal(parseCardAmount("5.1"), 510);
  for (const value of ["1.98", "-2", "1.999", "", "abc"]) assert.equal(parseCardAmount(value), null);
});

test("ranking aggregates successful payments and resolves ties consistently", () => {
  const records = [
    {accountId:"b", displayName:"B", amountCents:500, status:"succeeded"},
    {accountId:"a", displayName:"A", amountCents:300, status:"succeeded"},
    {accountId:"a", displayName:"A", amountCents:200, status:"succeeded"},
    {accountId:"c", displayName:"C", amountCents:9999, status:"refunded"},
    {accountId:"d", displayName:"D", amountCents:9999, status:"pending"},
  ];
  assert.deepEqual(rankPayments(records).map(row=>[row.accountId,row.totalCents]), [["a",500],["b",500]]);
});
