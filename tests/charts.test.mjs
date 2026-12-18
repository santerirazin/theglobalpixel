import test from "node:test";
import assert from "node:assert/strict";
import {aggregateTrades,orderedTrades,bucket,marketStats} from "../src/lib/charts/data.ts";
import {scale,priceRange,zoomDomain,panDomain,chartLayout,limitDomain} from "../src/lib/charts/scales.ts";
import {sma,ema,rsi,macd,bollinger} from "../src/lib/charts/indicators.ts";
const trade=(id,created_at,price_cents)=>({id,pixel_id:1,created_at,price_cents});
const rows=[
  trade("c","2026-01-05T00:00:40Z",120),
  trade("b","2026-01-05T00:00:10Z",80),
  trade("a","2026-01-05T00:00:10Z",100),
  trade("d","2026-01-05T00:02:00Z",150)
];
test("OHLC and volume use ordered executed trades only",()=>{
  const c=aggregateTrades(rows,"1m");
  assert.deepEqual(c.map(({open,high,low,close,volume,count})=>({open,high,low,close,volume,count})),[
    {open:100,high:120,low:80,close:120,volume:300,count:3},
    {open:150,high:150,low:150,close:150,volume:150,count:1}
  ]);
  assert.equal(c[0].end-c[0].time,60);
  assert.equal(c[1].time-c[0].time,120);
});
test("timestamp ties and microseconds have stable ordering",()=>{
  assert.deepEqual(orderedTrades([
    trade("a","2026-01-05T00:00:00.123900Z",1),
    trade("z","2026-01-05T00:00:00.123100Z",1),
    trade("b","2026-01-05T00:00:00.123900Z",1)
  ]).map(t=>t.id),["z","a","b"]);
});
test("UTC offsets, Monday weeks and calendar months",()=>{
  const t=Date.parse("2026-01-05T03:00:00+03:00")/1000;
  assert.equal(new Date(bucket(t,"1W")[0]*1000).toISOString(),"2026-01-05T00:00:00.000Z");
  const [a,b]=bucket(Date.parse("2024-02-29T12:00:00Z")/1000,"1M");
  assert.equal((b-a)/86400,29);
  assert.deepEqual(aggregateTrades([trade("a","2026-01-05T03:00:00+03:00",100),trade("b","2026-01-05T00:00:10Z",200)],"1m").map(c=>c.count),[2]);
});
test("empty, invalid and missing intervals never become trades",()=>{
  assert.deepEqual(aggregateTrades([],"ALL"),[]);
  assert.deepEqual(aggregateTrades([trade("a","invalid",1),trade("b","2026-01-01",0)],"1D"),[]);
  assert.equal(aggregateTrades(rows,"1m").length,2);
});
test("statistics distinguish recent volume and previous price",()=>{
  const s=marketStats(rows,Date.parse("2026-01-06T00:01:00Z"));
  assert.equal(s.latest,150);assert.equal(s.previous,120);
  assert.equal(s.count,1);assert.equal(s.volume,150);assert.equal(s.high,150);
});
test("price and time scales invert on desktop and mobile",()=>{
  for(const [w,h] of [[1200,460],[320,300],[375,280]]){
    const l=chartLayout(w,h,2);
    assert.ok(l.right>0&&l.priceBottom>l.priceTop&&l.volumeBottom<l.bottom);
    const y=scale(100,100.01,l.priceBottom,l.priceTop),x=scale(1000,5000,0,l.right);
    for(const n of [100,100.001,100.01])assert.ok(Math.abs(y.inverse(y.forward(n))-n)<1e-8);
    assert.equal(x.inverse(x.forward(2500)),2500);
  }
  assert.ok(priceRange(100,100)[1]>priceRange(100,100)[0]);
});
test("zoom anchors and pan clamps to bounds",()=>{
  const bounds={start:0,end:1000},d={start:200,end:600};
  assert.deepEqual(zoomDomain(d,bounds,.5,.5),{start:300,end:500});
  assert.deepEqual(panDomain(d,bounds,1000),{start:600,end:1000});
  assert.deepEqual(panDomain(d,bounds,-1000),{start:0,end:400});
});
test("viewport limits rendering without modifying source candles",()=>{
  const candles=Array.from({length:5000},(_,i)=>({time:i*60,end:(i+1)*60}));
  const d=limitDomain({start:0,end:300000},candles,100);
  assert.equal((d.end-d.start)/60,100);assert.equal(candles.length,5000);
});
test("technical indicators use defined warmup and known values",()=>{
  assert.deepEqual(sma([1,2,3,4],2),[null,1.5,2.5,3.5]);
  assert.deepEqual(ema([1,2,3,4],2),[null,1.5,2.5,3.5]);
  assert.equal(rsi([1,2,3,4],2)[2],100);
  assert.equal(rsi([1,1,1],2)[2],50);
  assert.equal(rsi([3,2,1],2)[2],0);
  assert.deepEqual(bollinger([1,3],2,2),{middle:[null,2],upper:[null,4],lower:[null,0]});
  const m=macd([1,2,3,4,5],2,3,2);
  assert.equal(m.line[2],.5);assert.equal(m.signal[3],.5);assert.equal(m.histogram[3],0);
});
test("large deterministic history aggregates without spreading arrays",()=>{
  const large=Array.from({length:100000},(_,i)=>trade(String(i).padStart(6,"0"),new Date(1700000000000+i*1000).toISOString(),100+i%30));
  const candles=aggregateTrades(large,"1H");
  assert.equal(candles.reduce((n,c)=>n+c.count,0),100000);
  assert.equal(candles.reduce((n,c)=>n+c.volume,0),large.reduce((n,t)=>n+t.price_cents,0));
});
