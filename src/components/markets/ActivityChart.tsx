"use client";

import { useMemo, useState } from "react";
import { aggregateCandles, type MarketTrade } from "@/lib/market-candles";

export default function ActivityChart({ trades, metric, status }: { trades: MarketTrade[]; status: "loading" | "ready" | "unavailable"; metric: "volume" | "count" }) {
  const [active,setActive]=useState<number | null>(null);
  const rows=useMemo(() => aggregateCandles(trades,86400).slice(-90),[trades]);
  const values=rows.map(r=>metric==="volume"?r.volume:r.count);
  const max=Math.max(1,...values);
  const selected=active==null ? null : rows[active];
  return <section className="market-chart activity-chart"><div className="terminal-chart-head"><div><span className="finance-kicker">COMPLETED TRADES</span><h2>{metric==="volume"?"Trading volume":"Market activity"}</h2></div></div>
    <p>{metric==="volume"?"Sum of executed prices in demo credits":"Number of completed transactions"} · UTC days with trades</p>
    {rows.length ? <><div className="activity-bars" role="group" aria-label="Daily observations">
      {rows.map((r,i)=><button key={r.time} style={{height:`${Math.max(1,values[i]/max*100)}%`}} onMouseEnter={()=>setActive(i)} onFocus={()=>setActive(i)} onClick={()=>setActive(i)} aria-label={`${new Date(r.time*1000).toISOString().slice(0,10)}: ${values[i]}`}/>)}
    </div><div className="activity-caption">{selected ? `${new Date(selected.time*1000).toISOString().slice(0,10)} · ${metric==="volume"?selected.volume.toFixed(2)+" demo credits":selected.count+" transactions"}` : "Select a bar to inspect its value."}</div></> :
    <div className="terminal-empty"><strong>{status==="loading"?"Loading activity":status==="unavailable"?"Market history unavailable":"No completed trades yet"}</strong><span>Daily activity appears after completed transactions.</span></div>}
  </section>;
}
