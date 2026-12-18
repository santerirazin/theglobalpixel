import test from "node:test";
import assert from "node:assert/strict";
import { aggregateCandles } from "../src/lib/market-candles.ts";

const trade=(id,created_at,price_cents)=>({id,pixel_id:1,created_at,price_cents});
test("OHLC follows execution order and volume sums completed prices",()=>{
  const rows=[
    trade("c","2026-12-01T10:04:00Z",250),
    trade("a","2026-12-01T10:01:00Z",100),
    trade("b","2026-12-01T10:02:00Z",400),
    trade("d","2026-12-01T10:06:00Z",175),
  ];
  const result=aggregateCandles(rows,300);
  assert.equal(result.length,2);
  assert.deepEqual(result[0],{time:Date.parse("2026-12-01T10:00:00Z")/1000,open:1,high:4,low:1,close:2.5,volume:7.5,count:3});
  assert.equal(result[1].close,1.75);
});
test("no candles are fabricated for gaps or invalid observations",()=>{
  const rows=[trade("a","2026-12-01T10:00:00Z",101),trade("b","2026-12-01T11:00:00Z",202),trade("c","invalid",99)];
  assert.equal(aggregateCandles(rows,300).length,2);
  assert.equal(aggregateCandles(rows,300,Date.parse("2026-12-01T10:30:00Z"))[0].volume,2.02);
  assert.deepEqual(aggregateCandles([],300),[]);
});
test("equal timestamps use stable IDs and cents sum without drift",()=>{
  const rows=[trade("b","2026-12-01T10:00:00Z",20),trade("a","2026-12-01T10:00:00Z",10)];
  const [bar]=aggregateCandles(rows,300);
  assert.equal(bar.open,.1); assert.equal(bar.close,.2); assert.equal(bar.volume,.3);
});
