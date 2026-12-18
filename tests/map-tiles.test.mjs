import test from "node:test";
import assert from "node:assert/strict";
import {viewportTiles,splitTile,tileBounds,tileKey,walkTiles} from "../src/lib/map/tiles.ts";
test("small pans reuse the same tile",()=>{
  assert.deepEqual(viewportTiles(10,10,90,90),viewportTiles(12,12,92,92));
  assert.equal(viewportTiles(0,0,999,999).length,1);
});
test("dense tiles load every child with bounded concurrency",async()=>{
  const visited=[];let active=0,peak=0;
  await walkTiles([{x:0,y:0,size:8}],async tile=>{
    active++;peak=Math.max(peak,active);visited.push(tile);
    await Promise.resolve();active--;return tile.size>1;
  },new AbortController().signal);
  assert.equal(visited.filter(t=>t.size===1).length,64);
  assert.ok(peak<=6);
});
test("viewport is covered across tile boundaries and clipped to the map",()=>{
  const tiles=viewportTiles(120,120,240,240);
  for(let y=120;y<=240;y++)for(let x=120;x<=240;x++)
    assert.ok(tiles.some(t=>{const b=tileBounds(t);return x>=b.minX&&x<=b.maxX&&y>=b.minY&&y<=b.maxY;}));
  assert.deepEqual(viewportTiles(-100,-100,-1,-1),[]);
  assert.equal(tileBounds({x:960,y:960,size:64}).maxX,999);
});
test("splitting dense tiles covers odd and even sizes",()=>{
  for(const size of [3,62,125,250]){
    const children=splitTile({x:0,y:0,size});
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)
      assert.ok(children.some(t=>x>=t.x&&x<t.x+t.size&&y>=t.y&&y<t.y+t.size));
  }
  assert.notEqual(tileKey({x:0,y:0,size:10},"all"),tileKey({x:0,y:0,size:10},"mine"));
});
