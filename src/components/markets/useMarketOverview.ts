"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type MarketSummary = { completed_trades: number; total_volume_cents: number; average_sale_cents: number | null; latest_sale_cents: number | null; active_listings: number; lowest_asking_cents: number | null };
export function useMarketOverview() {
  const [summary,setSummary]=useState<MarketSummary | null>(null);
  const [averageAsk,setAverageAsk]=useState<number | null>(null);
  const [portfolio,setPortfolio]=useState<{owned_pixels:number;total_purchase_cost_cents:number} | null>(null);
  useEffect(() => {
    let active=true;
    async function load() {
      if (!isSupabaseConfigured()) return;
      const db=createClient();
      const {data,error}=await db.rpc("market_summary");
      if (!active || error) return;
      setSummary(data?.[0] ?? null);
      const count=data?.[0]?.active_listings ?? 0;
      if (count>0 && count<=20000) {
        let total=0, received=0;
        for (let offset=0;offset<count;offset+=1000) {
          const result=await db.from("marketplace_listings").select("price_cents").order("id").range(offset,Math.min(count-1,offset+999));
          if (result.error) break;
          for (const row of result.data ?? []) { total+=Number(row.price_cents); received++; }
        }
        if (active && received===count) setAverageAsk(total/received);
      }
      const {data:session}=await db.auth.getSession();
      if (session.session) {
        const result=await db.rpc("portfolio_summary");
        if (active && result.data?.[0]) setPortfolio(result.data[0]);
      }
    }
    void load().catch(()=>{});
    return () => {active=false;};
  },[]);
  return {summary,averageAsk,portfolio};
}
