"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Purchase = { trade_id:string; pixel_id:number; side:"purchase"|"sale"; price_cents:number; created_at:string };
export default function DevicePortfolioHistory() {
  const [rows,setRows]=useState<Purchase[] | null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let active=true;
    async function load() {
      try {
        const {data,error}=await createClient().rpc("my_market_activity");
        if(error) throw error;
        if(active) setRows(((data??[]) as Purchase[]).filter(t=>t.side==="purchase").slice(0,3));
      } catch {if(active) setFailed(true);}
    }
    void load();
    return ()=>{active=false;};
  },[]);
  if(failed) return <div className="device-placeholder">History unavailable</div>;
  if(!rows) return <div className="device-placeholder">Loading history…</div>;
  if(!rows.length) return <div className="device-placeholder">No purchases recorded</div>;
  return <>{rows.map(t=><div className="device-row" key={t.trade_id}><span>#{String(t.pixel_id).padStart(6,"0")}</span>
    <b>{new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(t.price_cents/100)}</b></div>)}</>;
}