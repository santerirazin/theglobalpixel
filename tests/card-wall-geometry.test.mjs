import test from "node:test";
import assert from "node:assert/strict";
import {SIDE,CARD_WIDTH,CARD_HEIGHT,STEP_X,STEP_Y,WORLD_WIDTH,WORLD_HEIGHT,overview,cardCenter,cardAt,clampCamera,zoomAt} from "../src/lib/cards/geometry.ts";

test("the 100 by 100 matrix has permanent unique card numbers",()=>{
  assert.equal(SIDE,100);
  const positions=new Set();
  for(let id=1;id<=10000;id++){
    const p=cardCenter(id);
    assert.equal(cardAt(p.x,p.y),id);
    positions.add(p.x+","+p.y);
  }
  assert.equal(positions.size,10000);
  assert.equal(cardAt(WORLD_WIDTH,WORLD_HEIGHT),null);
  assert.equal(cardAt(-1,0),null);
});

test("spaces between cards do not select a neighboring card",()=>{
  assert.equal(cardAt(CARD_WIDTH+1,CARD_HEIGHT/2),null);
  assert.equal(cardAt(CARD_WIDTH/2,CARD_HEIGHT+1),null);
  assert.equal(cardAt(STEP_X+1,STEP_Y+1),102);
});

test("overview fits the complete wall on desktop and mobile",()=>{
  for(const view of [{width:1440,height:640},{width:375,height:420}]){
    const c=overview(view);
    assert.equal(c.x,WORLD_WIDTH/2);
    assert.equal(c.y,WORLD_HEIGHT/2);
    assert.ok(WORLD_WIDTH*c.zoom<view.width);
    assert.ok(WORLD_HEIGHT*c.zoom<view.height);
  }
});

test("zoom is bounded and edge cards can be centered",()=>{
  const view={width:1200,height:600};
  const edge=cardCenter(1);
  const c=clampCamera({...edge,zoom:1.55},view);
  assert.equal(c.x,edge.x);
  assert.equal(c.y,edge.y);
  assert.equal(zoomAt(c,view,600,300,100).zoom,3);
  assert.equal(zoomAt(c,view,600,300,.00001).zoom,overview(view).zoom);
});
