"use client";

import { useMemo } from "react";
import MarketChart from "@/components/markets/MarketChart";
import ActivityChart from "@/components/markets/ActivityChart";
import { useMarketTape } from "@/components/markets/useMarketTape";
import { useMarketOverview } from "@/components/markets/useMarketOverview";

const money=(n:number|null|undefined)=>n==null?"—":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
export default function AnalyticsPage() {
  const {trades,status}=useMarketTape();
  const {summary,averageAsk}=useMarketOverview();
  const bins=useMemo(()=>{
    if (!trades.length) return [];
    const prices=trades.map(t=>t.price_cents), low=Math.min(...prices), high=Math.max(...prices);
    const count=Array.from({length:10},()=>0);
    for (const price of prices) count[Math.min(9,Math.floor((price-low)/Math.max(1,high-low)*10))]++;
    return count.map((n,i)=>({count:n,low:low+(high-low)*i/10,high:low+(high-low)*(i+1)/10})).filter(b=>b.count>0);
  },[trades]);
  const metrics=[["Lowest active ask",money(summary?.lowest_asking_cents)],["Average active ask",money(averageAsk)],
    ["Latest executed sale",money(summary?.latest_sale_cents)],["Average executed sale",money(summary?.average_sale_cents)],
    ["Completed volume",money(summary?.total_volume_cents)],["Completed trades",summary?.completed_trades?.toLocaleString("en-US")??"—"]];
  return <main className="finance-container finance-page">
    <header className="finance-page-head"><span className="finance-kicker">MARKET INTELLIGENCE</span><h1>TGP Analytics</h1><p>Executed prices, transaction volume and active asking prices.</p></header>
    <div className="finance-metrics">{metrics.map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong><small>Demo credits · market data</small></article>)}</div>
    <MarketChart trades={trades} status={status}/>
    <div className="finance-chart-grid"><ActivityChart trades={trades} status={status} metric="volume"/><ActivityChart trades={trades} status={status} metric="count"/></div>
    <section className="market-chart"><span className="finance-kicker">COMPLETED TRADES</span><h2>Price distribution</h2>
      {bins.length ? <div className="finance-distribution">{bins.map((b,i)=><div key={i}><span>{money(Math.round(b.low))} – {money(Math.round(b.high))}</span><i><b style={{width:`${b.count/Math.max(...bins.map(x=>x.count))*100}%`}}/></i><strong>{b.count}</strong></div>)}</div> :
      <div className="terminal-empty"><strong>{status==="unavailable"?"History unavailable":"No completed trades yet"}</strong><span>Distribution appears after completed transactions.</span></div>}
    </section>
    <p className="finance-disclaimer">Asking prices are active offers. Executed prices come from completed demo trades. Portfolio purchase cost is historical spending and does not guarantee resale value.</p>
  </main>;
}
