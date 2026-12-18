"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownUp, ArrowUpRight, ListOrdered } from "lucide-react";
import MarketChart from "@/components/markets/MarketChart";
import { useMarketTape } from "@/components/markets/useMarketTape";
import { useMarketOverview } from "@/components/markets/useMarketOverview";
import { usePublicListings } from "@/components/markets/usePublicListings";

const money=(cents:number | null | undefined)=>cents==null?"—":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100);
export default function TradeTerminal() {
  const {trades,status}=useMarketTape();
  const {summary}=useMarketOverview();
  const {listings,status:listingStatus}=usePublicListings();
  const [side,setSide]=useState<"buy"|"sell">("buy");
  const recent=useMemo(()=>trades.filter(t=>Date.parse(t.created_at)>=Date.now()-86400000),[trades]);
  const volume=recent.reduce((n,t)=>n+t.price_cents,0);
  const prior=trades.findLast(t=>Date.parse(t.created_at)<=Date.now()-86400000);
  const last=trades.at(-1);
  const change=prior && last && prior.price_cents>0 && recent.length ? (last.price_cents-prior.price_cents)/prior.price_cents*100 : null;
  const asks=useMemo(()=>{
    const groups=new Map<number,number>();
    for(const l of listings) groups.set(l.price_cents,(groups.get(l.price_cents)??0)+1);
    return [...groups].sort(([a],[b])=>a-b).slice(0,8);
  },[listings]);
  return <main className="finance-container finance-page trade-terminal">
    <div className="trade-heading"><div><span className="finance-kicker">MARKET TERMINAL · DEMO</span><h1>TGP / Credits</h1><p>Fixed-price pixel trading</p></div><Link className="finance-secondary" href="/marketplace">Open marketplace <ArrowUpRight size={16}/></Link></div>
    <div className="trade-summary">
      {[["Last executed sale",money(summary?.latest_sale_cents)],["24h executed volume",status==="ready"?money(volume):"—"],["24h change",change===null?"—":(change>0?"+":"")+change.toFixed(2)+"%"],["24h sales",status==="ready"?String(recent.length):"—"],["Lowest active ask",money(summary?.lowest_asking_cents)],["Highest bid","Not supported"]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>
    <div className="trade-workspace">
      <MarketChart trades={trades} status={status}/>
      <section className="trade-panel"><div className="trade-panel-title"><ListOrdered size={18}/><h2>Sell listings</h2></div>
        <p>Active asking prices from the latest 100 listings.</p>
        <div className="trade-book"><div className="trade-book-head"><span>Price</span><span>Qty</span><span>Total</span></div>
          {asks.length ? asks.map(([price,qty])=><div className="trade-book-row" key={price} style={{"--depth":(qty/Math.max(...asks.map(a=>a[1]))*100)+"%"} as React.CSSProperties}><span>{money(price)}</span><span>{qty}</span><span>{money(price*qty)}</span></div>) : <div className="trade-book-empty">{listingStatus==="loading"?"Loading listings…":listingStatus==="unavailable"?"Listings unavailable":"No active sell listings"}</div>}
        </div><div className="trade-bids"><strong>Buy orders</strong><span>Buy orders are not supported.</span></div>
      </section>
      <section className="trade-panel trade-action"><div className="trade-tabs" role="group" aria-label="Trade action">
        <button aria-pressed={side==="buy"} onClick={()=>setSide("buy")}>Buy</button><button aria-pressed={side==="sell"} onClick={()=>setSide("sell")}>Sell</button>
      </div><h2>{side==="buy"?"Buy a pixel":"List a pixel"}</h2><p>{side==="buy"?"Choose an available pixel or an active fixed-price listing.":"Set an asking price for an owned pixel in the marketplace."}</p>
      <Link className="finance-primary" href={side==="buy"?"/marketplace#trade":"/marketplace#sell"}>{side==="buy"?"Browse purchases":"Create a listing"} <ArrowUpRight size={16}/></Link>
      <small>Demo credits only. A 3% fee applies to completed secondary sales.</small></section>
    </div>
    <section className="finance-section"><div className="finance-section-heading"><div><span className="finance-kicker">COMPLETED</span><h2>Recent transactions</h2></div><Link href="/activity">View activity <ArrowDownUp size={14}/></Link></div>
      <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Pixel ID</th><th>Executed price</th><th>Time (UTC)</th></tr></thead><tbody>
        {trades.length?trades.slice(-12).reverse().map(t=><tr key={t.id}><td><Link href={"/explore?pixel="+t.pixel_id}>#{String(t.pixel_id).padStart(6,"0")}</Link></td><td>{money(t.price_cents)}</td><td>{new Date(t.created_at).toLocaleString("en-US",{timeZone:"UTC"})}</td></tr>):<tr><td colSpan={3}>{status==="loading"?"Loading…":status==="unavailable"?"Activity unavailable":"No completed transactions"}</td></tr>}
      </tbody></table></div>
    </section>
    <section className="finance-section trade-history-link"><div><h2>Your orders and history</h2><p>Manage active listings and review completed purchases in your portfolio.</p></div><Link className="finance-secondary" href="/portfolio">Open portfolio <ArrowUpRight size={16}/></Link></section>
  </main>;
}