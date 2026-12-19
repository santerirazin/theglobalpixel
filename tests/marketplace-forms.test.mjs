import test from "node:test";
import assert from "node:assert/strict";
import {parsePixelId,parseUsdCents} from "../src/lib/marketplace/forms.ts";
test("pixel IDs accept only whole IDs in the map",()=>{
  assert.equal(parsePixelId(" 1 "),1);
  assert.equal(parsePixelId("1000000"),1000000);
  for(const s of ["","0","1000001","-1","1.5","1e3","abc"])assert.equal(parsePixelId(s),null);
});
test("USD prices are positive and represented in cents",()=>{
  assert.equal(parseUsdCents("0.01"),1);
  assert.equal(parseUsdCents(" 12.5 "),1250);
  assert.equal(parseUsdCents("9999999.99"),999999999);
  for(const s of ["","0","0.00","-2","1.234","1e2","NaN","1,50","10000000"])assert.equal(parseUsdCents(s),null);
});
