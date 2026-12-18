"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Compass, Layers3, MousePointer2, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ProductVisual } from "@/components/product-home/ProductVisual";
import { PixelArtwork } from "@/components/product-home/PixelArtwork";
import ProductStory from "@/components/product-home/ProductStory";
import { InfoTip } from "@/components/motion/InfoTip";
import ReadingProgress from "@/components/motion/ReadingProgress";
import ExecutedPriceChart from "@/components/product-home/ExecutedPriceChart";
import SalesChart from "@/components/charts/SalesChart";

type Listing = { id: string; pixel_id: number; x: number; y: number; color: string; price_cents: number };
type Summary = { completed_trades: number; latest_sale_cents: number | null; lowest_asking_cents: number | null; active_listings: number };
const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n/100);

function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { element.classList.remove("reveal-pending"); observer.disconnect(); }
    }, { threshold: .08 });
    if (element.getBoundingClientRect().top > window.innerHeight) {
      element.classList.add("reveal-pending"); observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}

const steps = [
  { icon: Compass, title: "Explore the map", text: "Navigate the shared grid of one million unique coordinates." },
  { icon: MousePointer2, title: "Discover pixels", text: "Inspect availability, ownership and current asking prices." },
  { icon: Wallet, title: "Purchase and customize", text: "Buy with demo credits and choose a color for your pixel." },
  { icon: Layers3, title: "Build your collection", text: "Track your holdings and list individual pixels for resale." },
];

export default function ProductHomepage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [owned, setOwned] = useState<number | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [prices, setPrices] = useState<number[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured()) { setState("unavailable"); return; }
      try {
        const db = createClient();
        const [market, offers, session, history] = await Promise.all([
          db.rpc("market_summary"),
          db.from("marketplace_listings").select("id,pixel_id,x,y,color,price_cents").order("price_cents", { ascending: true }).limit(3),
          db.auth.getSession(),
          db.rpc("get_market_analytics", { p_since: new Date(Date.now() - 30 * 86400000).toISOString(), p_bucket: "day" }),
        ]);
        if (!active) return;
        setSummary(market.data?.[0] ?? null); setListings(offers.data ?? []);
        setPrices((history.data ?? []).slice(-12).map(row => Number(row.average_price_cents)));
        setState(market.error || offers.error ? "unavailable" : "ready");
        if (session.data.session) {
          const collection = await db.rpc("portfolio_summary");
          if (active) { setOwned(collection.data?.[0]?.owned_pixels ?? null); setBalance(collection.data?.[0]?.demo_balance_cents ?? null); }
        }
      } catch { if (active) setState("unavailable"); }
    }
    void load(); return () => { active = false; };
  }, []);
  const metrics = [
    { label: "Lowest asking price", value: summary?.lowest_asking_cents == null ? "—" : usd(summary.lowest_asking_cents), note: "Active listings" },
    { label: "Latest completed sale", value: summary?.latest_sale_cents == null ? "—" : usd(summary.latest_sale_cents), note: "Executed price" },
    { label: "Completed trades", value: summary ? summary.completed_trades.toLocaleString("en-US") : "—", note: "All-time transactions" },
    { label: "Your collection", value: owned == null ? "—" : owned.toLocaleString("en-US"), note: owned == null ? "Sign in to view holdings" : "Pixels owned" },
  ];
  return <main className="product-home">
    <ReadingProgress/>
    <section className="product-hero product-container">
      <div className="product-hero-copy">
        <span className="product-eyebrow"><span className="product-indicator"/> THE GLOBAL PIXEL</span>
        <h1>Own a Piece of the Digital World.</h1>
        <p>Discover, collect and trade unique digital pixels on a global marketplace.</p>
        <div className="product-actions"><Link className="product-primary" href="/explore">Explore the Map <ArrowRight size={18}/></Link>
          <Link className="product-secondary" href="/marketplace">Explore Marketplace <ArrowUpRight size={17}/></Link></div>
        <div className="hero-caption"><span>1,000,000</span> unique coordinates <i/> Demo marketplace</div>
      </div>
      <ProductVisual data={{ prices, listings, owned }}/>
    </section>
    <div className="product-container product-sections">
      {owned != null && <section className="personal-overview"><div><span className="product-eyebrow">YOUR ACCOUNT</span><strong>{balance == null ? "—" : usd(balance)}</strong><small>Demo balance</small></div>
        <div className="product-actions"><Link className="product-secondary" href="/collection">See my collection</Link><Link className="product-secondary" href="/marketplace">Sell pixels</Link></div></section>}
      <Reveal><section className="product-section">
        <div className="product-section-heading"><div><span className="product-eyebrow">MARKET OVERVIEW</span><h2>The market at a glance</h2></div>
          <Link className="product-inline-link" href="/statistics">View statistics <ArrowUpRight size={16}/></Link></div>
        <div className="product-metrics">{metrics.map(m => <article key={m.label}><span>{m.label}</span><strong>{m.value}</strong><small>{m.note}</small></article>)}</div>
        {state === "unavailable" && <p className="product-note">Market data is currently unavailable.</p>}
      </section></Reveal>
      <Reveal><section className="product-section product-map-section">
        <div className="product-map-art"><PixelArtwork/><span className="map-art-label">Illustrated map preview</span></div>
        <div className="product-section-copy"><span className="product-eyebrow">THE GLOBAL MAP</span><h2>One map. A million coordinates.</h2>
          <p>Explore a shared grid where every pixel has a permanent position. Select a coordinate to see its ownership and availability.</p>
          <Link className="product-inline-link" href="/explore">Open the map <ArrowRight size={17}/></Link></div>
      </section></Reveal>
      <Reveal><section className="product-section">
        <div className="product-section-heading"><div><span className="product-eyebrow">PIXEL MARKET</span><h2>Active listings</h2></div>
          <Link className="product-inline-link" href="/marketplace">View marketplace <ArrowUpRight size={16}/></Link></div>
        {listings.length ? <div className="product-listings">{listings.map(l => <article key={l.id}>
          <div className="listing-pixel-art"><i style={{ backgroundColor: l.color }}/></div>
          <div className="listing-card-body"><span>Pixel #{String(l.pixel_id).padStart(6,"0")}</span><small>Coordinates {l.x}, {l.y}</small>
          <strong>{usd(l.price_cents)}</strong><small>Asking price · demo credits</small>
          <Link className="product-inline-link" href={`/explore?pixel=${l.pixel_id}`}>View pixel <ArrowRight size={16}/></Link></div>
        </article>)}</div> : <div className="product-empty">{state === "loading" ? "Loading active listings…" : state === "unavailable" ? "Listings are currently unavailable." : "No active listings yet."}</div>}
      </section></Reveal>
      <Reveal><div className="chart-explainer"><InfoTip label="About executed prices">Executed prices are amounts paid in completed sales. Active asking prices can differ.</InfoTip></div><ExecutedPriceChart/></Reveal>
      <Reveal><SalesChart/></Reveal>
      <Reveal><section className="product-section">
        <div className="product-section-heading"><div><span className="product-eyebrow">GETTING STARTED</span><h2>How it works</h2></div></div>
        <div className="product-steps">{steps.map(({ icon: Icon, title, text }, i) => <article key={title}>
          <div className="step-icon"><Icon size={23}/></div><small>0{i+1}</small><h3>{title}</h3><p>{text}</p></article>)}</div>
      </section></Reveal>
      <ProductStory data={{ prices, listings, owned }}/>
      <Reveal><section className="product-final"><div><span className="product-eyebrow">EXPLORE THE GRID</span><h2>Find your next pixel.</h2></div>
        <Link className="product-primary" href="/explore">Explore the Map <ArrowRight size={18}/></Link></section></Reveal>
      <footer className="product-footer"><strong>THE GLOBAL PIXEL</strong><nav aria-label="Footer">
        {[["About","/about"],["Marketplace","/marketplace"],["Map","/explore"],["Statistics","/statistics"],["Help","/help"],["Terms","/policies/terms-of-service"],["Privacy","/policies/privacy-policy"],["Contact","/contact"]].map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
      </nav><small>Demo credits only. Resale and profit are not guaranteed.</small></footer>
    </div>
  </main>;
}
