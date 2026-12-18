"use client";

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { aggregateCandles, intervals, type MarketTrade } from "@/lib/market-candles";

type Interval = typeof intervals[number]["label"];
const money=(n:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(n);
const date=(time:number)=>new Date(time*1000).toLocaleString("en-US",{timeZone:"UTC",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});

export default function MarketChart({ trades,status,compact=false,title }: {
  trades:MarketTrade[]; status:"loading"|"ready"|"unavailable"; compact?:boolean; title?:string;
}) {
  const [selected,setSelected]=useState<Interval>("ALL");
  const [cursor,setCursor]=useState<number | null>(null);
  const available=useMemo(()=>{
    const age=trades.length?(Date.now()-Date.parse(trades[0].created_at))/1000:0;
    return intervals.filter(i=>i.label==="ALL" || (["1D","1W","1M"].includes(i.label) && age>=i.duration));
  },[trades]);
  const period=available.find(i=>i.label===selected) ?? intervals[6];
  const points=useMemo(()=>{
    if(!trades.length) return [];
    const end=Date.now()/1000, start=Number.isFinite(period.duration)?end-period.duration:Date.parse(trades[0].created_at)/1000;
    const bucket=Math.max(period.label==="ALL"?60:period.bucket,Math.ceil(Math.max(0,end-start)/240/60)*60);
    return aggregateCandles(trades,bucket,start*1000).map(c=>({time:c.time,value:c.close}));
  },[trades,period]);
  const low=points.length?Math.min(...points.map(p=>p.value)):0;
  const high=points.length?Math.max(...points.map(p=>p.value)):0;
  const pad=high===low?Math.max(.01,high*.025):(high-low)*.12;
  const min=low-pad, max=high+pad;
  const first=points[0]?.time ?? 0, last=points.at(-1)?.time ?? 0;
  const x=(time:number)=>last===first?300:8+(time-first)/(last-first)*584;
  const y=(value:number)=>172-(value-min)/(max-min)*160;
  const line=points.length===1?"M 294 "+y(points[0].value)+" H 306":
    points.map((p,i)=>(i?"L ":"M ")+x(p.time)+" "+y(p.value)).join(" ");
  const area=points.length>1?line+" L "+x(last)+" 180 L "+x(first)+" 180 Z":"";
  const active=cursor===null?null:points[Math.min(cursor,points.length-1)];
  const current=active ?? points.at(-1);
  function pointAt(e:PointerEvent<HTMLDivElement>) {
    if(!points.length) return;
    const r=e.currentTarget.getBoundingClientRect();
    const t=first+Math.max(0,Math.min(1,((e.clientX-r.left)/r.width*600-8)/584))*(last-first);
    let nearest=0;
    for(let i=1;i<points.length;i++) if(Math.abs(points[i].time-t)<Math.abs(points[nearest].time-t)) nearest=i;
    setCursor(nearest);
  }
  function key(e:KeyboardEvent<HTMLDivElement>) {
    if(!points.length || !["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
    e.preventDefault();
    setCursor(i=>e.key==="Home"?0:e.key==="End"?points.length-1:Math.max(0,Math.min(points.length-1,(i??points.length-1)+(e.key==="ArrowLeft"?-1:1))));
  }
  return <section className={"market-chart simple-chart "+(compact?"market-chart-compact":"")} aria-label="Executed price history">
    <div className="simple-chart-head"><div><h2>{title ?? "Price history"}</h2><span className="chart-caption">Completed sales · demo credits</span></div>
      <div className="terminal-periods" role="group" aria-label="Chart timeframe">{available.map(i=><button key={i.label} aria-pressed={period.label===i.label} onClick={()=>{setSelected(i.label);setCursor(null);}}>{i.label}</button>)}</div>
    </div>
    {points.length ? <>
      <div className="simple-chart-value financial-data">{money(current!.value)} <small>{date(current!.time)} UTC</small></div>
      <div className="simple-chart-plot" role="slider" tabIndex={0} aria-label="Price history" aria-valuemin={0} aria-valuemax={points.length-1}
        aria-valuenow={cursor===null?points.length-1:Math.min(cursor,points.length-1)} aria-valuetext={current?money(current.value)+" at "+date(current.time)+" UTC":""}
        onPointerMove={pointAt} onPointerDown={pointAt} onPointerLeave={()=>setCursor(null)} onKeyDown={key} onBlur={()=>setCursor(null)}>
        <svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
          {[12,92,172].map(n=><path key={n} d={"M 0 "+n+" H 600"} stroke="currentColor" opacity=".12" strokeDasharray="3 5" vectorEffect="non-scaling-stroke"/>)}
          {area && <path d={area} fill="var(--chart-fill)"/>}
          <path d={line} fill="none" stroke="var(--fin-blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
          {active && <path d={"M "+x(active.time)+" 0 V 180"} stroke="currentColor" opacity=".55" strokeDasharray="3 4" vectorEffect="non-scaling-stroke"/>}
        </svg>
      </div>
    </> : <div className="simple-chart-empty"><span>{status==="loading"?"Loading price history":status==="unavailable"?"Price history unavailable":"No completed sales yet"}</span></div>}
  </section>;
}