"use client";

import Link from "next/link";
import { useState } from "react";
import DeviceShowcase from "@/components/showcase/DeviceShowcase";
import { ArrowDownLeft, ArrowUpRight, Map } from "lucide-react";
import PixelGlassArtwork from "@/components/visuals/PixelGlassArtwork";
import MarketChart from "@/components/markets/MarketChart";
import { useMarketTape } from "@/components/markets/useMarketTape";
import { useMarketOverview } from "@/components/markets/useMarketOverview";

const money=(n:number|null|undefined)=>n==null?"—":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
export default function ProductHomepage() {
  const {trades,status}=useMarketTape();
  const {summary,portfolio}=useMarketOverview();
  const [previewOpen,setPreviewOpen]=useState(false);
  return <main className="simple-home finance-container">
    <section className="simple-hero">
      <div className="simple-hero-copy"><span className="simple-eyebrow"><i/> TGP MARKETPLACE</span>
        <h1>Your pixel marketplace.</h1>
        <p>Discover, own and trade unique pixels.</p>
        <div className="simple-actions">
          <Link className="welcome-cta" href="/explore">Buy pixels <ArrowUpRight size={18}/></Link>
          <Link className="glass-button" href="/marketplace#sell">Sell pixels <ArrowDownLeft size={18}/></Link>
        </div>
        <Link className="map-shortcut" href="/explore"><Map size={16}/> Open pixel map <ArrowUpRight size={14}/></Link>
      </div>
      <PixelGlassArtwork className="home-art"/>
    </section>
    <section className="simple-market">
      <div className="simple-metrics">
        {[["Latest sale",money(summary?.latest_sale_cents)],["Lowest ask",money(summary?.lowest_asking_cents)],["Active listings",summary?.active_listings?.toLocaleString("en-US")??"—"]].map(([label,value])=>
          <article key={label} className="glass-panel"><span>{label}</span><strong className="financial-data">{value}</strong></article>)}
      </div>
      <MarketChart trades={trades} status={status} title="Price history"/>
    </section>
    <div className="simple-links"><Link href="/portfolio">Your portfolio ↗</Link><Link href="/analytics">Market analytics ↗</Link></div>
    <details className="home-preview" onToggle={e=>setPreviewOpen(e.currentTarget.open)}><summary>App preview</summary>{previewOpen && <DeviceShowcase trades={trades} summary={summary} portfolio={portfolio}/>}</details>
    <footer className="simple-footer"><span>Demo credits have no cash value.</span><nav><Link href="/about">About</Link><Link href="/help">Help</Link><Link href="/policies">Policies</Link></nav></footer>
  </main>;
}