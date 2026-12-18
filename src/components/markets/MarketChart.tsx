"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CandlestickSeries, ColorType, CrosshairMode, HistogramSeries, createChart, type IChartApi, type ISeriesApi, type UTCTimestamp } from "lightweight-charts";
import { aggregateCandles, intervals, type Candle, type MarketTrade } from "@/lib/market-candles";

const money = (n: number) => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(n);
type Interval = typeof intervals[number]["label"];

export default function MarketChart({ trades, status, compact=false, title }: { trades: MarketTrade[]; status: "loading" | "ready" | "unavailable"; compact?: boolean; title?: string }) {
  const host=useRef<HTMLDivElement>(null);
  const chart=useRef<IChartApi | null>(null);
  const candles=useRef<ISeriesApi<"Candlestick"> | null>(null);
  const volume=useRef<ISeriesApi<"Histogram"> | null>(null);
  const previous=useRef<Candle[]>([]);
  const [selected,setSelected]=useState<Interval>("ALL");
  const previousPeriod=useRef<Interval>("ALL");
  const [hover,setHover]=useState<Candle | null>(null);
  const available=useMemo(() => {
    const oldest=trades.length ? Date.parse(trades[0].created_at) : Date.now();
    const newest=trades.length ? Date.parse(trades.at(-1)!.created_at) : 0;
    const age=(Date.now()-oldest)/1000, recent=(Date.now()-newest)/1000;
    return intervals.filter(i => i.label==="ALL" || (trades.length>0 && age>=i.duration && recent<i.duration));
  },[trades]);
  const period=available.find(i => i.label===selected) ?? intervals[6];
  const age=trades.length ? (Date.now()-Date.parse(trades[0].created_at))/1000 : 0;
  const bucket=period.label==="ALL" ? age<3600?60:age<86400?300:age<604800?3600:age<31536000?86400:2592000 : period.bucket;
  const data=useMemo(() => aggregateCandles(trades,bucket,Number.isFinite(period.duration) ? Date.now()-period.duration*1000 : 0),[trades,period,bucket]);
  const current=hover ?? data.at(-1);
  useEffect(()=>{
    if(previousPeriod.current!==selected && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      host.current?.animate([{opacity:.7},{opacity:1}],{duration:220,easing:"ease-out"});
    }
    previousPeriod.current=selected;
  },[selected]);
  useEffect(() => {
    if (!host.current) return;
    const api=createChart(host.current,{
      autoSize:true, layout:{background:{type:ColorType.Solid,color:"#171b24"},textColor:"#a0a9b7",attributionLogo:true},
      grid:{vertLines:{color:"rgba(255,255,255,.07)"},horzLines:{color:"rgba(255,255,255,.045)"}},
      crosshair:{mode:CrosshairMode.Normal,vertLine:{color:"#76869a",labelBackgroundColor:"#303b4a"},horzLine:{color:"#76869a",labelBackgroundColor:"#303b4a"}},
      rightPriceScale:{borderColor:"#2b3340"},timeScale:{borderColor:"#2b3340",timeVisible:true,secondsVisible:false},
      handleScroll:false,handleScale:false,
    });
    chart.current=api;
    candles.current=api.addSeries(CandlestickSeries,{upColor:"#26a69a",downColor:"#ef5350",borderVisible:false,wickUpColor:"#26a69a",wickDownColor:"#ef5350",priceFormat:{type:"price",precision:2,minMove:.01}});
    volume.current=api.addSeries(HistogramSeries,{priceFormat:{type:"volume"},priceLineVisible:false,lastValueVisible:false},1);
    api.panes()[1]?.setHeight(75);
    api.subscribeCrosshairMove(param => {
      if (typeof param.time !== "number") { setHover(null); return; }
      const bar=param.seriesData.get(candles.current!);
      const vol=param.seriesData.get(volume.current!);
      if (bar && "open" in bar) setHover({time:param.time,open:bar.open,high:bar.high,low:bar.low,close:bar.close,volume:vol && "value" in vol ? vol.value : 0,count:0});
      else setHover(null);
    });
    return () => { api.remove(); chart.current=null; candles.current=null; volume.current=null; previous.current=[]; };
  },[]);
  useEffect(() => {
    if (!candles.current || !volume.current || !chart.current) return;
    setHover(null);
    const priceBar=(c:Candle)=>({time:c.time as UTCTimestamp,open:c.open,high:c.high,low:c.low,close:c.close});
    const volumeBar=(c:Candle)=>({time:c.time as UTCTimestamp,value:c.volume,color:c.close>c.open ? "rgba(38,166,154,.65)" : c.close<c.open ? "rgba(239,83,80,.65)" : "rgba(117,128,145,.55)"});
    const old=previous.current;
    const same=(a:Candle,b:Candle)=>a.time===b.time && a.open===b.open && a.high===b.high && a.low===b.low && a.close===b.close && a.volume===b.volume;
    const incremental=old.length>0 && data.length>=old.length && data[old.length-1]?.time===old.at(-1)?.time && old.slice(0,-1).every((c,i)=>same(c,data[i]));
    if (incremental) {
      for (const c of data.slice(old.length-1)) { candles.current.update(priceBar(c)); volume.current.update(volumeBar(c)); }
    } else {
      candles.current.setData(data.map(priceBar)); volume.current.setData(data.map(volumeBar));
      chart.current.timeScale().fitContent();
    }
    previous.current=data;
  },[data]);
  return <section className={`market-chart ${compact?"market-chart-compact":""}`} aria-label="Executed TGP price chart">
    <div className="terminal-chart-head"><div><span className="finance-kicker">EXECUTED MARKET · DEMO</span><h2>{title ?? (compact?"TGP / credits":"TGP price performance")}</h2></div>
      <div className="terminal-periods" role="group" aria-label="Chart timeframe">{available.map(i=><button key={i.label} aria-pressed={period.label===i.label} onClick={()=>setSelected(i.label)}>{i.label}</button>)}</div></div>
    <div className="terminal-ohlc" aria-live="off">{current ? <>
      <span>{new Date(current.time*1000).toLocaleString("en-US",{timeZone:"UTC",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})} UTC</span>
      <span>O <b>{money(current.open)}</b></span><span>H <b>{money(current.high)}</b></span><span>L <b>{money(current.low)}</b></span><span>C <b>{money(current.close)}</b></span><span>Vol <b>{money(current.volume)}</b></span>
    </> : <span>OHLC and volume appear after completed trades.</span>}</div>
    <div className="terminal-plot-wrap" style={{display:data.length ? "block" : "none"}}>
      <div className="terminal-plot" ref={host}/>
      {hover && <div className="terminal-floating" aria-hidden="true">
        <strong>{new Date(hover.time*1000).toLocaleString("en-US",{timeZone:"UTC"})} UTC</strong>
        <span>O {money(hover.open)} · H {money(hover.high)}</span><span>L {money(hover.low)} · C {money(hover.close)}</span>
        <span>Volume {money(hover.volume)} · demo credits</span>
      </div>}
    </div>
    {!data.length && <div className="terminal-empty"><strong>{status==="loading"?"Loading market history":status==="unavailable"?"Market history unavailable":"No completed trades yet"}</strong><span>Price candles and transaction volume appear when completed demo trades are recorded.</span></div>}
    <div className="terminal-chart-foot"><span>Executed prices · demo credits</span><span>Volume · sum of completed trade prices</span></div>
  </section>;
}
