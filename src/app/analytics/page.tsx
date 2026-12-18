"use client";
import {useEffect,useState} from "react";
import {MarketChart} from "@/components/charts/TgpChart";
import SalesChart from "@/components/charts/SalesChart";
import {DistributionChart,type Bin} from "@/components/charts/DistributionChart";
import {createClient} from "@/lib/supabase/client";
import {isSupabaseConfigured} from "@/lib/supabase/config";
import {usd} from "@/lib/charts/data";
type Summary={completed_trades:number;total_volume_cents:number;average_sale_cents:number|null;latest_sale_cents:number|null};
const periods=[{label:"24H",days:1},{label:"7D",days:7},{label:"30D",days:30},{label:"90D",days:90},{label:"1Y",days:365},{label:"ALL",days:0}];
export default function AnalyticsPage(){
  const [period,setPeriod]=useState("30D"),[bins,setBins]=useState<Bin[]>([]),[summary,setSummary]=useState<Summary|null>(null),[status,setStatus]=useState("loading");
  useEffect(()=>{
    const controller=new AbortController();setStatus("loading");
    async function load(){
      if(!isSupabaseConfigured()){setStatus("unavailable");return;}
      try {
        const d=periods.find(p=>p.label===period)!.days,db=createClient();
        const [dist,totals]=await Promise.all([
          db.rpc("get_market_price_distribution",{p_since:d?new Date(Date.now()-d*86400000).toISOString():null}).abortSignal(controller.signal),
          db.rpc("market_summary").abortSignal(controller.signal)
        ]);
        if(controller.signal.aborted)return;
        if(dist.error||totals.error){setStatus("unavailable");return;}
        setBins(dist.data??[]);setSummary(totals.data?.[0]??null);setStatus("ready");
      }catch{if(!controller.signal.aborted)setStatus("unavailable");}
    }
    void load();return ()=>controller.abort();
  },[period]);
  return <main className="analytics-workspace"><div className="page-heading"><div><div className="section-label">VERIFIED TRADE DATA <span className="label-rule"/></div><h1>Statistics</h1><p>Prices, volume and activity from completed transactions.</p></div><div className="analytics-currency">USD · executed sales</div></div>
    {status==="unavailable"&&<p className="market-notice error">Market statistics are currently unavailable.</p>}
    <div className="analytics-kpis"><article><span>Average sale · all time</span><strong>{summary?.average_sale_cents==null?"—":usd(summary.average_sale_cents)}</strong></article>
    <article><span>Latest executed sale</span><strong>{summary?.latest_sale_cents==null?"—":usd(summary.latest_sale_cents)}</strong></article>
    <article><span>Trading volume · all time</span><strong>{summary?usd(summary.total_volume_cents):"—"}</strong></article>
    <article><span>Completed trades · all time</span><strong>{summary?.completed_trades.toLocaleString("en-US")??"—"}</strong></article></div>
    <MarketChart title="Executed price history"/><SalesChart/><MarketChart title="Trading volume" metric="volume"/>
    <div className="timeframe-tabs" role="group" aria-label="Distribution period">{periods.map(p=><button key={p.label} aria-pressed={period===p.label} onClick={()=>setPeriod(p.label)}>{p.label}</button>)}</div>
    {status==="ready"?<DistributionChart bins={bins}/>:<p className="chart-empty">{status==="loading"?"Loading distribution…":"Distribution unavailable."}</p>}
    <p className="analytics-methodology">Volume is the sum of completed sale prices in USD. Listings are excluded. Historical prices do not guarantee future returns.</p>
  </main>;
}