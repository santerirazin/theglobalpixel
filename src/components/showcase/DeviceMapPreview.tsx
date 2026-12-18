"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type Pixel = { id:number; x:number; y:number; status:"available"|"owned"|"listed"; color:string; asking_price_cents:number|null; owner_username:string|null };
export default function DeviceMapPreview() {
  const [cells,setCells]=useState<Map<number,Pixel>>(new Map());
  const [selected,setSelected]=useState(65);
  const [status,setStatus]=useState<"loading"|"ready"|"unavailable">("loading");
  useEffect(()=>{
    let active=true;
    async function load() {
      if(!isSupabaseConfigured()) {setStatus("unavailable");return;}
      try {
        const {data,error}=await createClient().rpc("get_map_pixels",{p_min_x:0,p_max_x:11,p_min_y:0,p_max_y:11,p_filter:"all"});
        if(error) throw error;
        if(active) {
          const map=new Map<number,Pixel>();
          for(const pixel of (data??[]) as Pixel[]) map.set(pixel.y*12+pixel.x,pixel);
          setCells(map);setStatus("ready");
        }
      } catch {if(active) setStatus("unavailable");}
    }
    void load();
    return ()=>{active=false;};
  },[]);
  const pixel=cells.get(selected);
  function move(event:KeyboardEvent<HTMLButtonElement>,i:number) {
    const offsets:Record<string,number>={ArrowLeft:-1,ArrowRight:1,ArrowUp:-12,ArrowDown:12};
    if(!(event.key in offsets)) return;
    event.preventDefault();
    const next=Math.max(0,Math.min(143,i+offsets[event.key]));
    setSelected(next);
    (event.currentTarget.parentElement?.children[next] as HTMLButtonElement | undefined)?.focus();
  }
  return <>
    <div className="device-label">Asset map · select a cell</div>
    <div className="device-map">
      {Array.from({length:144},(_,i)=>{
        const item=cells.get(i);
        return <button type="button" aria-label={'Coordinates '+i%12+', '+Math.floor(i/12)} aria-pressed={selected===i}
          tabIndex={selected===i?0:-1} key={i} style={item && item.status!=="available"?{backgroundColor:item.color}:undefined}
          onClick={()=>setSelected(i)} onKeyDown={event=>move(event,i)}/>;
      })}
    </div>
    <div className="device-row"><span>Coordinates</span><b>{selected%12}, {Math.floor(selected/12)}</b></div>
    <div className="device-row"><span>Pixel</span><b>{pixel?"#"+String(pixel.id).padStart(6,"0"):status==="loading"?"Loading":"Unavailable"}</b></div>
    {pixel && <div className="device-row"><span>Status</span><b>{pixel.status}</b></div>}
  </>;
}