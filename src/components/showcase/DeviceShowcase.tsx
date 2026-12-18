"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { Activity, ArrowUpRight, BarChart3, BriefcaseBusiness, Grid2X2, LayoutDashboard, LineChart, ListFilter, MousePointer2 } from "lucide-react";
import DevicePortfolioHistory from "@/components/showcase/DevicePortfolioHistory";
import DeviceMapPreview from "@/components/showcase/DeviceMapPreview";
import type { MarketSummary } from "@/components/markets/useMarketOverview";
import { usePublicListings } from "@/components/markets/usePublicListings";
import { aggregateCandles, type MarketTrade } from "@/lib/market-candles";

const stages = [
  { title:"Market overview", description:"Follow executed prices, active listings and recent activity in a compact market overview.", href:"/analytics", icon:LayoutDashboard },
  { title:"Trading terminal", description:"Review price history and available sell listings before choosing a fixed-price trade.", href:"/trade", icon:LineChart },
  { title:"Marketplace", description:"Browse individual pixels, compare asking prices and open a listing to explore it.", href:"/marketplace", icon:ListFilter },
  { title:"Portfolio", description:"See your owned assets, acquisition costs and current listings in one place.", href:"/portfolio", icon:BriefcaseBusiness },
  { title:"Asset explorer", description:"Navigate the pixel map, select coordinates and inspect individual asset details.", href:"/explore", icon:Grid2X2 },
];
const money=(cents:number | null | undefined)=>cents==null?"—":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100);
const count=(n:number | undefined)=>n==null?"—":n.toLocaleString("en-US");

function MiniCandles({ trades }: { trades:MarketTrade[] }) {
  const bars=aggregateCandles(trades,3600).slice(-24);
  if (!bars.length) return <div className="device-chart-empty"><BarChart3 size={20}/><span>Price history unavailable</span></div>;
  const lo=Math.min(...bars.map(b=>b.low)), hi=Math.max(...bars.map(b=>b.high));
  const y=(v:number)=>56-(v-lo)/(hi-lo||1)*44;
  const step=220/bars.length;
  return <svg className="device-mini-chart" viewBox="0 0 230 78" role="img" aria-label="Candles from completed transactions">
    {[12,32,52,72].map(v=><path key={v} d={'M0 '+v+' H230'} stroke="#303b49" strokeWidth=".7"/>)}
    {bars.map((b,i)=>{const x=5+i*step, color=b.close>=b.open?"#26a69a":"#ef5350";
      return <g key={b.time}><path d={'M'+x+' '+y(b.high)+' V'+y(b.low)} stroke={color}/><rect x={x-Math.min(4,step*.3)} y={Math.min(y(b.open),y(b.close))} width={Math.min(8,step*.6)} height={Math.max(1.5,Math.abs(y(b.open)-y(b.close)))} fill={color}/><rect x={x-Math.min(4,step*.3)} y={75-Math.max(2,b.volume/Math.max(...bars.map(x=>x.volume))*12)} width={Math.min(8,step*.6)} height={Math.max(2,b.volume/Math.max(...bars.map(x=>x.volume))*12)} fill={color} opacity=".55"/></g>;
    })}
  </svg>;
}

type PreviewData = { trades:MarketTrade[]; summary:MarketSummary | null; portfolio:{owned_pixels:number;total_purchase_cost_cents:number} | null };
function DeviceScreen({ stage,trades,summary,portfolio,onSelect }: PreviewData & { stage:number; onSelect:(index:number)=>void }) {
  const {listings,status}=usePublicListings();

  return <div className="device-screen">
    <div className="device-status"><span>9:41</span><span className="device-island"/><span className="device-signal">▮▮▮ <i/></span></div>
    <div className="device-app-header"><span className="device-app-mark"><i/><i/><i/></span><strong>THE GLOBAL PIXEL</strong></div>
    <div className="device-screen-body" key={stage}>
      <div className="device-screen-title">{stages[stage].title}</div>
      {(stage===0 || stage===1) && <>
        <div className="device-label">Latest executed sale</div><div className="device-price">{money(summary?.latest_sale_cents)}</div>
        <div className="device-chart-box"><div className="device-chart-label">TGP / credits <span>1H candles</span></div><MiniCandles trades={trades}/></div>
        {stage===0 ? <><div className="device-label">Market overview</div><div className="device-two"><div><small>Active listings</small><b>{count(summary?.active_listings)}</b></div><div><small>Completed</small><b>{count(summary?.completed_trades)}</b></div></div>
          <div className="device-label">Recent activity</div>{trades.length ? trades.slice(-3).reverse().map(t=><div className="device-row" key={t.id}><span>#{String(t.pixel_id).padStart(6,"0")}</span><b>{money(t.price_cents)}</b></div>) : <div className="device-row">No activity available</div>}</>
          : <><div className="device-label">Fixed-price trading</div><div className="device-two"><div><small>Lowest ask</small><b>{money(summary?.lowest_asking_cents)}</b></div><div><small>Orders</small><b>{count(summary?.active_listings)}</b></div></div><div className="device-trade-buttons"><span>Buy</span><span>Sell</span></div></>}
      </>}
      {stage===2 && <><div className="device-label">Active sell listings</div>{listings.length ? listings.slice(0,5).map(l=><div className="device-listing" key={l.id}><i style={{backgroundColor:l.color}}/><div><b>#{String(l.pixel_id).padStart(6,"0")}</b><small>Coordinates {l.x}, {l.y}</small></div><b>{money(l.price_cents)}</b></div>) : <div className="device-placeholder">{status==="loading"?"Loading listings…":status==="unavailable"?"Listings unavailable":"No active listings"}</div>}</>}
      {stage===3 && <><div className="device-label">Owned pixels</div><div className="device-price">{count(portfolio?.owned_pixels)}</div><div className="device-two"><div><small>Acquisition cost</small><b>{money(portfolio?.total_purchase_cost_cents)}</b></div></div><div className="device-label">Acquisition history</div>{portfolio?<DevicePortfolioHistory/>:<div className="device-placeholder">Sign in to view your portfolio</div>}</>}
      {stage===4 && <DeviceMapPreview/>}
    </div>
    <div className="device-bottom-nav" aria-label="Preview screens">{stages.map((s,i)=><button key={s.title} type="button" aria-label={s.title+" preview"} aria-pressed={i===stage} onClick={()=>onSelect(i)}><s.icon/></button>)}</div>
    <div className="device-home-indicator"/>
  </div>;
}

export default function DeviceShowcase({trades,summary,portfolio}: PreviewData) {
  const [stage,setStage]=useState(0);
  const items=useRef<(HTMLElement | null)[]>([]);
  const frame=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    let pending=0;
    const update=()=>{
      pending=0;
      if (window.innerWidth<900) return;
      const rect=items.current[0]?.parentElement?.getBoundingClientRect();
      if (!rect || rect.bottom<0 || rect.top>window.innerHeight) return;
      const middle=window.innerHeight*.48;
      let nearest=0, distance=Infinity;
      items.current.forEach((item,i)=>{if (!item) return; const r=item.getBoundingClientRect(); const d=Math.abs(r.top+r.height/2-middle); if(d<distance){nearest=i;distance=d;}});
      setStage(nearest);
    };
    const onScroll=()=>{if (!pending) pending=window.requestAnimationFrame(update);};
    window.addEventListener("scroll",onScroll,{passive:true}); window.addEventListener("resize",onScroll);
    return ()=>{window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);window.cancelAnimationFrame(pending);};
  },[]);
  function select(index:number) {
    setStage(index);
  }
  function tilt(event:PointerEvent<HTMLDivElement>) {
    if (event.pointerType!=="mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !frame.current) return;
    const r=event.currentTarget.getBoundingClientRect(), x=(event.clientX-r.left)/r.width-.5, y=(event.clientY-r.top)/r.height-.5;
    frame.current.style.setProperty("--tilt-x",(-y*7)+"deg"); frame.current.style.setProperty("--tilt-y",(x*9)+"deg");
    frame.current.style.setProperty("--shine-x",((x+.5)*100)+"%");
  }
  function reset() { if(frame.current) {frame.current.style.removeProperty("--tilt-x");frame.current.style.removeProperty("--tilt-y");frame.current.style.removeProperty("--shine-x");} }
  return <section className="showcase finance-section" aria-labelledby="showcase-title">
    <div className="finance-section-heading"><div><span className="finance-kicker">PRODUCT TOUR</span><h2 id="showcase-title">The platform in your hands</h2></div></div>
    <div className="showcase-layout">
      <div className="showcase-steps">{stages.map((s,i)=><article ref={el=>{items.current[i]=el;}} className={'showcase-step '+(stage===i?"is-active":"")} key={s.title}>
        <button type="button" onClick={()=>select(i)} aria-pressed={stage===i}><span className="showcase-step-icon"><s.icon size={20}/></span><span><small>{String(i+1).padStart(2,"0")} / 05</small><strong>{s.title}</strong></span></button>
        <p>{s.description}</p><Link href={s.href}>Open {s.title.toLowerCase()} <ArrowUpRight size={14}/></Link>
      </article>)}</div>
      <div className="showcase-sticky"><div className="showcase-stage">
        <div className="showcase-orbit orbit-a"/><div className="showcase-orbit orbit-b"/>
        <div className="device-perspective" onPointerMove={tilt} onPointerLeave={reset}>
          <div className="device-frame" ref={frame}><span className="device-button button-left-one"/><span className="device-button button-left-two"/><span className="device-button button-right"/><DeviceScreen stage={stage} trades={trades} summary={summary} portfolio={portfolio} onSelect={select}/></div>
        </div>
        <div className="showcase-caption"><MousePointer2 size={14}/><span>Interactive app preview</span><Activity size={14}/></div>
      </div></div>
    </div>
    <div className="showcase-mobile-description"><p>{stages[stage].description}</p><Link href={stages[stage].href}>Open {stages[stage].title.toLowerCase()} <ArrowUpRight size={14}/></Link></div>
  </section>;
}