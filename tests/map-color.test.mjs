import test from "node:test";
import assert from "node:assert/strict";
import {colorContrast,pixelOutline} from "../src/lib/map/color.ts";
test("legacy light pixels get a dark outline on a light board",()=>{
  assert.ok(colorContrast("#D4DBE5","#F6F8FB")<2.5);
  assert.equal(pixelOutline("#D4DBE5"),"#26364B");
});
test("the default pixel color stands out on both boards",()=>{
  assert.ok(colorContrast("#7186A2","#F6F8FB")>=3);
  assert.ok(colorContrast("#7186A2","#111924")>=3);
  assert.equal(pixelOutline("#101924"),"#E5EEFC");
});
