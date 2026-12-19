import test from "node:test";
import assert from "node:assert/strict";
import {formatPixelId,matchesPixelId,pixelSearchRanges} from "../src/lib/marketplace/pixel-id.ts";
test("displayed IDs and zero-prefixed searches match",()=>{
  assert.equal(formatPixelId(201),"#000201");
  assert.equal(formatPixelId(1000000),"#1000000");
  assert.equal(matchesPixelId(201,"#000201"),true);
  assert.equal(matchesPixelId(201,"000"),true);
  assert.equal(matchesPixelId(1000,"000"),false);
  assert.equal(matchesPixelId(202,"000201"),false);
  assert.equal(matchesPixelId(201,"201"),true);
  assert.equal(matchesPixelId(201000,"201"),true);
  assert.equal(matchesPixelId(1000000,"1000000"),true);
  assert.deepEqual(pixelSearchRanges("abc"),[]);
  assert.equal(matchesPixelId(359073,""),true);
});
