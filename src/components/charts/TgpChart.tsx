"use client";
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Maximize2, Minimize2, Minus, Plus, RotateCcw, SlidersHorizontal, Crosshair } from "lucide-react";
import { aggregateTrades, intervals, marketStats, orderedTrades, usd, utcLabel, type Candle, type Interval, type Trade } from "@/lib/charts/data";
import { clampDomain, limitDomain, panDomain, zoomDomain, type Domain } from "@/lib/charts/scales";
import { makeFrame, paint, type ChartType, type Indicator, type Metric, type Palette, type Settings } from "@/lib/charts/render";
import { useTradeHistory } from "./useTradeHistory";
import "./tgp-chart.css";

const indicators: Indicator[]=["SMA","EMA","BB","RSI","MACD","Volume MA"];
const types: ChartType[]=["Candle","Line","Area","OHLC"];
const defaults: Settings={type:"Candle",enabled:[],period:14,multiplier:2,fast:12,slow:26,signal:9};
const initialPalette: Palette={background:"#10151d",text:"#f1f4f8",muted:"#9ba7b6",grid:"#27303b",up:"#26a69a",down:"#ef5350",accent:"#579cf0",line:"#758192"};
function palette(el:HTMLElement): Palette {
  const css=getComputedStyle(el), get=(name:string,fallback:string)=>css.getPropertyValue("--chart-"+name).trim()||fallback;
  return {background:get("bg",initialPalette.background),text:get("text",initialPalette.text),muted:get("muted",initialPalette.muted),
    grid:get("grid",initialPalette.grid),up:get("up",initialPalette.up),down:get("down",initialPalette.down),accent:get("accent",initialPalette.accent),line:initialPalette.line};
}
function boundsFor(c:Candle[]):Domain {
  if(!c.length)return {start:0,end:1};
  const first=c[0],last=c[c.length-1], pad=Math.max(1,(last.end-last.time)*.5);
  return {start:first.time-pad,end:last.end+pad};
}
function initialDomain(c:Candle[],bounds:Domain):Domain {
  if(c.length<=120)return bounds;
  return clampDomain({start:c[c.length-120].time-(c[c.length-120].end-c[c.length-120].time)*.5,end:bounds.end},bounds);
}
function nearest(c:Candle[],time:number):Candle | undefined {
  if(!c.length)return undefined;
  let lo=0,hi=c.length-1;
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(c[mid].end<time)lo=mid+1;else hi=mid;}
  if(lo>0 && Math.abs((c[lo-1].time+c[lo-1].end)/2-time)<Math.abs((c[lo].time+c[lo].end)/2-time))return c[lo-1];
  return c[lo];
}
type Props={trades:Trade[]; title:string; metric?:Metric; partial?:boolean; compact?:boolean; subtitle?:string; account?:boolean};
export function TgpChart({trades,title,metric="price",partial=false,compact=false,subtitle,account=false}:Props) {
  const [interval,setInterval]=useState<Interval>("1D");
  const [settings,setSettings]=useState<Settings>(defaults);
  const [crosshair,setCrosshair]=useState(true);
  const [expanded,setExpanded]=useState(false);
  const [domain,setDomain]=useState<Domain|null>(null);
  const [manualRange,setManualRange]=useState<[number,number]|null>(null);
  const [size,setSize]=useState({width:0,height:0});
  const [theme,setTheme]=useState(0);
  const host=useRef<HTMLDivElement>(null), plot=useRef<HTMLDivElement>(null), base=useRef<HTMLCanvasElement>(null), overlay=useRef<HTMLCanvasElement>(null), output=useRef<HTMLOutputElement>(null);
  const pointer=useRef<{x:number;y:number}|null>(null), drag=useRef<{x:number;domain:Domain}|null>(null), touches=useRef(new Map<number,number>()), pinch=useRef<{distance:number;domain:Domain}|null>(null);
  const priceDrag=useRef<{y:number;range:[number,number]}|null>(null);
  const sorted=useMemo(()=>orderedTrades(trades),[trades]);
  const candles=useMemo(()=>aggregateTrades(sorted,interval),[sorted,interval]);
  const bounds=useMemo(()=>boundsFor(candles),[candles]);
  const activeDomain=useMemo(()=>limitDomain(domain ? clampDomain(domain,bounds) : initialDomain(candles,bounds),candles),[domain,bounds,candles]);
  const stats=useMemo(()=>marketStats(sorted),[sorted]);
  const frame=useMemo(()=>makeFrame(candles,activeDomain,size.width,size.height,settings,metric,manualRange),[candles,activeDomain,size,settings,metric,manualRange]);
  const frameRef=useRef(frame);frameRef.current=frame;
  const drawRef=useRef<()=>void>(()=>{});
  useEffect(()=>{
    const el=plot.current;if(!el)return;
    const observer=new ResizeObserver(([entry])=>setSize({width:Math.round(entry.contentRect.width),height:Math.round(entry.contentRect.height)}));
    observer.observe(el);
    const themeObserver=new MutationObserver(()=>setTheme(n=>n+1));
    themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
    return ()=>{observer.disconnect();themeObserver.disconnect();};
  },[]);
  useEffect(()=>{
    if(!base.current || !overlay.current || !host.current || !size.width || !size.height)return;
    const dpr=window.devicePixelRatio||1;
    for(const canvas of [base.current,overlay.current]) {canvas.width=Math.round(size.width*dpr);canvas.height=Math.round(size.height*dpr);canvas.getContext("2d")?.setTransform(dpr,0,0,dpr,0,0);}
    const ctx=base.current.getContext("2d");if(!ctx)return;
    const colors=palette(host.current);paint(ctx,frame,candles,settings,metric,colors);
    drawRef.current=()=>{
      const c=overlay.current?.getContext("2d");if(!c)return;
      c.clearRect(0,0,size.width,size.height);
      const pos=pointer.current;
      if(!crosshair||!pos||pos.x<0||pos.x>frame.layout.right||pos.y<0||pos.y>frame.layout.bottom) {if(output.current)output.current.textContent="";return;}
      const time=frame.x.inverse(pos.x), selected=nearest(candles,time);
      c.strokeStyle=colors.line;c.lineWidth=1;c.setLineDash([4,3]);c.beginPath();
      c.moveTo(pos.x,0);c.lineTo(pos.x,frame.layout.bottom);c.moveTo(0,pos.y);c.lineTo(frame.layout.right,pos.y);c.stroke();c.setLineDash([]);
      if(output.current && selected) {
        const val=metric==="price" ? `O ${usd(selected.open)}  H ${usd(selected.high)}  L ${usd(selected.low)}  C ${usd(selected.close)}` : metric==="count" ? `${selected.count} purchases` : usd(selected.volume);
        output.current.textContent=`${utcLabel(selected.time)} UTC · ${val} · Vol ${usd(selected.volume)}`;
      }
      if(pos.y>=frame.layout.priceTop && pos.y<=frame.layout.priceBottom) {
        const value=frame.y.inverse(pos.y), text=metric==="count"?Math.round(value).toLocaleString("en-US"):usd(value);
        c.fillStyle=colors.accent;c.fillRect(frame.layout.right,pos.y-9,size.width-frame.layout.right,18);
        c.font="11px system-ui";c.textBaseline="middle";c.fillStyle=colors.background;c.fillText(text,frame.layout.right+4,pos.y);
      }
    };
    drawRef.current();
  },[frame,candles,settings,metric,size,crosshair,theme]);
  const raf=useRef<number|null>(null);
  useEffect(()=>{
    const canvas=base.current;
    if(!canvas||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
    const animation=canvas.animate([{opacity:.65},{opacity:1}],{duration:160,easing:"ease-out"});
    return ()=>animation.cancel();
  },[interval,settings.type]);
  function redraw() {if(raf.current!==null)return;raf.current=requestAnimationFrame(()=>{raf.current=null;drawRef.current();});}
  useEffect(()=>()=>{if(raf.current!==null)cancelAnimationFrame(raf.current);},[]);
  useEffect(()=>{
    const el=plot.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{
      if(!e.ctrlKey&&!e.metaKey)return;
      e.preventDefault();const r=el.getBoundingClientRect();
      const anchor=(e.clientX-r.left)/Math.max(1,frameRef.current.layout.right);
      setDomain(d=>zoomDomain(d??activeDomain,bounds,Math.exp(Math.max(-1,Math.min(1,e.deltaY*.003))),anchor));
    };
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>el.removeEventListener("wheel",wheel);
  },[activeDomain,bounds]);
  useEffect(()=>{
    if(!expanded)return;
    const escape=(e:KeyboardEvent)=>{if(e.key==="Escape")setExpanded(false);};
    window.addEventListener("keydown",escape);return ()=>window.removeEventListener("keydown",escape);
  },[expanded]);
  function point(e:ReactPointerEvent<HTMLDivElement>) {
    const rect=e.currentTarget.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top};
  }
  function down(e:ReactPointerEvent<HTMLDivElement>) {
    const p=point(e);pointer.current=p;
    if(metric==="price"&&p.x>=frame.layout.right){priceDrag.current={y:p.y,range:[frame.range[0],frame.range[1]]};e.currentTarget.setPointerCapture(e.pointerId);return;}
    touches.current.set(e.pointerId,p.x);e.currentTarget.setPointerCapture(e.pointerId);
    if(touches.current.size===2) {const xs=[...touches.current.values()];pinch.current={distance:Math.max(1,Math.abs(xs[0]-xs[1])),domain:activeDomain};drag.current=null;}
    else drag.current={x:p.x,domain:activeDomain};
    redraw();
  }
  function move(e:ReactPointerEvent<HTMLDivElement>) {
    const p=point(e);pointer.current=p;
    if(priceDrag.current){
      const d=priceDrag.current,center=(d.range[0]+d.range[1])/2;
      const half=Math.max(.5,(d.range[1]-d.range[0])/2*Math.exp(Math.max(-5,Math.min(5,(p.y-d.y)/120))));
      setManualRange([Math.max(0,center-half),center+half]);return;
    }
    if(touches.current.has(e.pointerId))touches.current.set(e.pointerId,p.x);
    if(pinch.current && touches.current.size===2) {
      const xs=[...touches.current.values()],distance=Math.max(1,Math.abs(xs[0]-xs[1]));
      setDomain(zoomDomain(pinch.current.domain,bounds,pinch.current.distance/distance,(xs[0]+xs[1])/2/Math.max(1,frame.layout.right)));
    } else if(drag.current && touches.current.has(e.pointerId)) {
      const d=drag.current, delta=(d.x-p.x)/Math.max(1,frame.layout.right)*(d.domain.end-d.domain.start);
      if(Math.abs(d.x-p.x)>3)setDomain(panDomain(d.domain,bounds,delta));
    }
    redraw();
  }
  function up(e:ReactPointerEvent<HTMLDivElement>) {
    priceDrag.current=null;
    touches.current.delete(e.pointerId);drag.current=null;pinch.current=null;
    if(e.pointerType==="mouse")pointer.current=point(e);
    redraw();
  }
  function zoom(factor:number) {setDomain(d=>zoomDomain(d??activeDomain,bounds,factor,.5));}
  function key(e:ReactKeyboardEvent<HTMLDivElement>) {
    if(e.key==="+"||e.key==="="){e.preventDefault();zoom(.7);}
    else if(e.key==="-"){e.preventDefault();zoom(1.4);}
    else if(e.key==="Home"){e.preventDefault();setDomain(null);setManualRange(null);}
    else if(e.key==="ArrowLeft"||e.key==="ArrowRight") {
      e.preventDefault();const p=pointer.current??{x:frame.layout.right/2,y:frame.layout.priceBottom/2};
      pointer.current={...p,x:Math.max(0,Math.min(frame.layout.right,p.x+(e.key==="ArrowLeft"?-12:12)))};redraw();
    }
  }
  function toggleIndicator(i:Indicator) {setSettings(s=>({...s,enabled:s.enabled.includes(i)?s.enabled.filter(v=>v!==i):[...s.enabled,i]}));}
  const delta=stats.latest!==null&&stats.previous!==null?stats.latest-stats.previous:null;
  return <section ref={host} className={`tgp-chart ${expanded?"chart-expanded":""} ${compact?"chart-compact":""}`} aria-label={title}>
    <header className="tgp-chart-header"><div><div className="tgp-chart-kicker">{account?"TGP · ACCOUNT PURCHASES":"TGP · EXECUTED TRADES"}</div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>
      {metric==="price" && <div className="tgp-chart-price"><strong>{stats.latest===null?"—":usd(stats.latest)}</strong>
        {!account && <span className={delta===null?"":delta>0?"chart-up":delta<0?"chart-down":""}>{delta===null||partial?"24h change unavailable":`${delta>0?"+":delta<0?"−":""}${usd(Math.abs(delta))} (${stats.previous ? (delta/stats.previous*100).toFixed(2):"0"}%) · 24h`}</span>}</div>}
    </header>
    {metric==="price" && sorted.length>0 && !partial && !account && <div className="tgp-chart-stats">
      <span>24h high <b>{stats.high===null?"—":usd(stats.high)}</b></span><span>24h low <b>{stats.low===null?"—":usd(stats.low)}</b></span>
      <span>24h volume <b>{usd(stats.volume)}</b></span><span>24h trades <b>{stats.count.toLocaleString("en-US")}</b></span><span>All trades <b>{stats.total.toLocaleString("en-US")}</b></span>
    </div>}
    {partial && <p className="chart-warning">Earlier transactions have not been loaded. Statistics may be incomplete.</p>}
    <div className="tgp-chart-toolbar">
      <div className="chart-intervals" role="group" aria-label="Candle interval UTC">{intervals.map(i=><button key={i} aria-pressed={interval===i} onClick={()=>{setInterval(i);setDomain(null);setManualRange(null);}}>{i}</button>)}</div>
      <div className="chart-tools">
        {metric==="price" && <><select aria-label="Chart type" value={settings.type} onChange={e=>setSettings(s=>({...s,type:e.target.value as ChartType}))}>{types.map(t=><option key={t}>{t}</option>)}</select>
        <details className="chart-settings"><summary aria-label="Indicator settings"><SlidersHorizontal size={16}/> <span>Indicators</span></summary>
          <div className="chart-settings-menu">{indicators.map(i=><label key={i}><input type="checkbox" checked={settings.enabled.includes(i)} onChange={()=>toggleIndicator(i)}/>{i}</label>)}
          {(["period","multiplier","fast","slow","signal"] as const).map(k=><label key={k}>{k}<input type="number" min={k==="multiplier"?0.1:1} max={k==="multiplier"?10:200} step={k==="multiplier"?0.1:1} value={settings[k]} onChange={e=>{const v=Number(e.target.value);if(v>0&&v<=(k==="multiplier"?10:200))setSettings(s=>({...s,[k]:k==="multiplier"?v:Math.floor(v)}));}}/></label>)}</div>
        </details></>}
        <button title="Zoom in" aria-label="Zoom in" onClick={()=>zoom(.7)}><Plus size={16}/></button>
        <button title="Zoom out" aria-label="Zoom out" onClick={()=>zoom(1.4)}><Minus size={16}/></button>
        <button title="Reset view" aria-label="Reset view" onClick={()=>{setDomain(null);setManualRange(null);}}><RotateCcw size={15}/></button>
        <button title="Crosshair" aria-label="Crosshair" aria-pressed={crosshair} onClick={()=>setCrosshair(v=>!v)}><Crosshair size={16}/></button>
        <button title="Expand chart" aria-label={expanded?"Close expanded chart":"Expand chart"} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={16}/>:<Maximize2 size={16}/>}</button>
      </div>
    </div>
    {candles.length ? <>
      <output ref={output} className="chart-readout" aria-live="off">{""}</output>
      <div ref={plot} className="tgp-chart-plot" tabIndex={0} role="application" aria-label={`${title}. Use arrow keys to inspect, plus and minus to zoom.`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onPointerLeave={()=>{if(!touches.current.size){pointer.current=null;redraw();}}} onKeyDown={key}>
        <canvas ref={base} aria-hidden="true"/><canvas ref={overlay} aria-hidden="true"/>
      </div>
      <div className="chart-footnote">UTC · {interval==="ALL"?"Automatic interval":`${interval} intervals`} · Drag to pan · Pinch or Ctrl + scroll to zoom{metric==="price"?" · Drag price axis to scale":""} · Up to 1,500 bars per view</div>
    </> : <div className="chart-empty">No completed transactions available for this chart.</div>}
  </section>;
}
export function MarketChart({pixel,title="Executed price history",metric="price",compact=false,subtitle}:{pixel?:number;title?:string;metric?:Metric;compact?:boolean;subtitle?:string}) {
  const {trades,status,partial,loadingMore,loadError,loadOlder}=useTradeHistory(pixel);
  if(status!=="ready")return <section className="tgp-chart"><header className="tgp-chart-header"><h2>{title}</h2></header><div className="chart-empty">{status==="loading"?"Loading completed transactions…":"Transaction history is currently unavailable."}</div></section>;
  return <><TgpChart trades={trades} title={title} metric={metric} partial={partial} compact={compact} subtitle={subtitle}/>
    {partial && <div className="chart-history-actions"><button onClick={loadOlder} disabled={loadingMore}>{loadingMore?"Loading earlier trades…":"Load earlier trades"}</button>{loadError&&<span>Earlier history could not be loaded. Try again.</span>}</div>}
  </>;
}
export function MarketChartDisclosure() {
  const [open,setOpen]=useState(false);
  return <details className="market-chart-disclosure" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>Market price history</summary>
    {open&&<MarketChart title="Market price history" subtitle="Completed sales across the global pixel market."/>}
  </details>;
}
