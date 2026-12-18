"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { MarketTrade } from "@/lib/market-candles";

export function useMarketTape() {
  const [trades, setTrades] = useState<MarketTrade[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  useEffect(() => {
    let active = true;
    let pending = false;
    let knownCount = -1;
    async function load() {
      if (pending) return;
      if (!isSupabaseConfigured()) { setStatus("unavailable"); return; }
      pending = true;
      try {
        const db = createClient();
        const check=await db.from("public_market_activity").select("id",{count:"exact",head:true});
        if (check.error || check.count==null) throw check.error ?? new Error("History count unavailable");
        if (check.count===knownCount) return;
        if (check.count>20000) throw new Error("History exceeds the supported client limit");
        const all: MarketTrade[] = [];
        let total=Infinity;
        while (all.length<total) {
          const offset=all.length;
          if (offset>=20000) throw new Error("History exceeds the supported client limit");
          const { data, error, count } = await db.from("public_market_activity").select("id,pixel_id,created_at,price_cents",offset===0?{count:"exact"}:undefined)
            .order("created_at", { ascending: true }).order("id", { ascending: true }).range(offset,Math.min(offset+999,19999));
          if (error) throw error;
          if (offset===0) {
            if (count==null || count>20000) throw new Error("History count is unavailable or exceeds the supported client limit");
            total=count;
          }
          all.push(...(data ?? []));
          if (!data?.length && all.length<total) throw new Error("Incomplete market history");
          if (!active) return;
        }
        if (active) { knownCount=all.length; setTrades(all); setStatus("ready"); }
      } catch { knownCount=-1; if (active) { setTrades([]); setStatus("unavailable"); } }
      finally { pending=false; }
    }
    void load();
    const timer=window.setInterval(() => { if (!document.hidden) void load(); },60000);
    return () => { active=false; window.clearInterval(timer); };
  }, []);
  return { trades, status };
}
