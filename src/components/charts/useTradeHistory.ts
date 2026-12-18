"use client";
import {useMemo,useSyncExternalStore} from "react";
import {createClient} from "@/lib/supabase/client";
import {isSupabaseConfigured} from "@/lib/supabase/config";
import type {Trade} from "@/lib/charts/data";
type Snapshot={trades:Trade[];status:"loading"|"ready"|"unavailable";partial:boolean;loadingMore?:boolean;loadError?:boolean};
const initial:Snapshot={trades:[],status:"loading",partial:false};
type Store={snapshot:Snapshot;listeners:Set<()=>void>;controller?:AbortController;timer?:ReturnType<typeof setInterval>;count?:number};
const stores=new Map<number|undefined,Store>();
const PAGE=1000, BATCH=10000;
function getStore(pixel?:number):Store {
  let s=stores.get(pixel);if(!s){s={snapshot:initial,listeners:new Set()};stores.set(pixel,s);}return s;
}
function publish(s:Store,snapshot:Snapshot){s.snapshot=snapshot;for(const listener of s.listeners)listener();}
async function page(pixel:number|undefined,offset:number,signal:AbortSignal) {
  let q=createClient().from("public_market_activity").select("id,pixel_id,created_at,price_cents",{count:"exact"})
    .order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+PAGE-1).abortSignal(signal);
  if(pixel!==undefined)q=q.eq("pixel_id",pixel);
  const result=await q;if(result.error)throw new Error(result.error.message);
  return {rows:(result.data??[]) as Trade[],count:result.count};
}
function unique(rows:Trade[]) {const seen=new Set<string>();return rows.filter(t=>{if(seen.has(t.id))return false;seen.add(t.id);return true;});}
async function collect(pixel:number|undefined,start:number,end:number,signal:AbortSignal) {
  const rows:Trade[]=[];
  for(let offset=start;offset<end;offset+=PAGE){
    const p=await page(pixel,offset,signal);rows.push(...p.rows);if(p.rows.length<PAGE)break;
  }
  return rows;
}
async function refresh(s:Store,pixel?:number) {
  if(s.controller)return;
  if(!isSupabaseConfigured()){publish(s,{trades:[],status:"unavailable",partial:false});return;}
  const controller=new AbortController();s.controller=controller;
  try {
    const first=await page(pixel,0,controller.signal),head=first.rows,count=first.count??head.length,old=s.snapshot.trades;
    if(s.snapshot.status==="ready"&&s.count===count&&old[0]?.id===head[0]?.id)return;
    const index=old.length?head.findIndex(t=>t.id===old[0].id):-1;
    let trades:Trade[];
    if(index>=0&&s.count!==undefined&&count>=s.count&&count-s.count===index)trades=[...head.slice(0,index),...old];
    else {
      const target=Math.min(count,Math.max(BATCH,old.length));
      trades=[...head,...await collect(pixel,PAGE,target,controller.signal)];
    }
    if(controller.signal.aborted)return;
    trades=unique(trades);s.count=count;publish(s,{trades,status:"ready",partial:trades.length<count});
  } catch {if(!controller.signal.aborted)publish(s,{...s.snapshot,status:"unavailable"});}
  finally {if(s.controller===controller)s.controller=undefined;}
}
async function older(s:Store,pixel?:number) {
  if(s.controller||!s.snapshot.partial)return;
  const controller=new AbortController();s.controller=controller;
  publish(s,{...s.snapshot,loadingMore:true,loadError:false});
  try {
    const start=s.snapshot.trades.length,end=Math.min(s.count??start,start+BATCH);
    const extra=await collect(pixel,start,end,controller.signal);
    if(controller.signal.aborted)return;
    const trades=unique([...s.snapshot.trades,...extra]);
    publish(s,{trades,status:"ready",partial:trades.length<(s.count??trades.length),loadingMore:false,loadError:extra.length===0});
  } catch {if(!controller.signal.aborted)publish(s,{...s.snapshot,loadingMore:false,loadError:true});}
  finally {if(s.controller===controller)s.controller=undefined;}
}
function subscribe(s:Store,listener:()=>void,pixel?:number) {
  s.listeners.add(listener);
  if(s.listeners.size===1){void refresh(s,pixel);s.timer=setInterval(()=>{if(document.visibilityState==="visible")void refresh(s,pixel);},60000);}
  return ()=>{s.listeners.delete(listener);if(!s.listeners.size){s.controller?.abort();s.controller=undefined;if(s.timer)clearInterval(s.timer);}};
}
export function useTradeHistory(pixel?:number) {
  const store=useMemo(()=>getStore(pixel),[pixel]);
  const access=useMemo(()=>({subscribe:(listener:()=>void)=>subscribe(store,listener,pixel),snapshot:()=>store.snapshot,loadOlder:()=>void older(store,pixel)}),[store,pixel]);
  const snapshot=useSyncExternalStore(access.subscribe,access.snapshot,()=>initial);
  return {...snapshot,loadOlder:access.loadOlder};
}