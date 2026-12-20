import test from "node:test";
import assert from "node:assert/strict";
import {parseCardNumber,cardCenter,cardAt} from "../src/lib/cards/geometry.ts";

test("card search accepts the full range and resolves to exact matrix positions",()=>{
  for(const value of ["1","100","101","5000","10000","00042"]){
    const result=parseCardNumber(value);
    assert.equal(result.id,Number(value));
    const point=cardCenter(result.id);
    assert.equal(cardAt(point.x,point.y),result.id);
  }
});

test("empty, malformed and out-of-range searches are rejected",()=>{
  for(const value of ["","0","10001","-1","1.5","1e3"," 12","abc","999999999999999999999999"]){
    const result=parseCardNumber(value);
    assert.equal(result.id,undefined);
    assert.ok(result.error);
  }
});
