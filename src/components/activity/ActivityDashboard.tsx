"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type Trade = { id: string; pixel_id: number; price_cents: number; fee_cents: number; sale_type: "initial" | "secondary"; created_at: string };
type Listing = { id: string; pixel_id: number; x: number; y: number; price_cents: number; username: string; created_at: string };
type Summary = { completed_trades: number; total_volume_cents: number; average_sale_cents: number | null; latest_sale_cents: number | null; active_listings: number; lowest_asking_cents: number | null };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function ActivityDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured()) { setError("Connect Supabase to view verified market data."); setLoading(false); return; }
      const supabase = createClient();
      const [summaryResult, tradeResult, listingResult] = await Promise.all([
        supabase.rpc("market_summary"),
        supabase.from("public_market_activity").select("id, pixel_id, price_cents, fee_cents, sale_type, created_at").order("created_at", { ascending: false }).limit(50),
        supabase.from("marketplace_listings").select("id, pixel_id, x, y, price_cents, username, created_at").order("created_at", { ascending: false }).limit(50),
      ]);
      if (!active) return;
      const failure = summaryResult.error ?? tradeResult.error ?? listingResult.error;
      if (failure) setError(failure.message);
      else { setSummary(summaryResult.data?.[0] ?? null); setTrades(tradeResult.data ?? []); setListings(listingResult.data ?? []); }
      setLoading(false);
    }
    void load(); return () => { active = false; };
  }, []);

  return <main className="marketplace-page"><header className="profile-header marketplace-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><nav className="market-nav"><Link href="/marketplace">Marketplace</Link><Link href="/collection">Collection</Link></nav></header><div className="marketplace-shell"><div className="section-label">TRANSPARENT MARKET DATA <span className="label-rule" /></div><h1>Market activity</h1><p className="marketplace-intro">Completed sales and seller asking prices are reported separately.</p>
    {error && <p className="market-notice error" role="alert">{error}</p>}{loading ? <div className="market-empty">Loading verified activity…</div> : <>
      <section className="portfolio-metrics activity-metrics"><article><span>Completed trades</span><strong className="financial-data">{summary?.completed_trades ?? 0}</strong></article><article><span>Historical volume</span><strong className="financial-data">{money(summary?.total_volume_cents ?? 0)}</strong></article><article><span>Average completed sale</span><strong className="financial-data">{summary && summary.completed_trades >= 2 && summary.average_sale_cents !== null ? money(Math.round(summary.average_sale_cents)) : "Unavailable"}</strong></article><article><span>Latest completed sale</span><strong className="financial-data">{summary?.latest_sale_cents == null ? "No completed sales" : money(summary.latest_sale_cents)}</strong></article></section>
      <section className="market-section glass"><div className="market-section-head"><div><span className="market-overline">COMPLETED SALES</span><h2>Verified transaction history</h2><p>Only completed database transactions appear here.</p></div></div>{trades.length ? <div className="listing-table"><div className="trade-row trade-labels"><span>PIXEL</span><span>SALE PRICE</span><span>SALE TYPE / FEE</span><span>DATE</span></div>{trades.map((trade) => <article className="trade-row" key={trade.id}><span>#{String(trade.pixel_id).padStart(6, "0")}</span><strong className="financial-data">{money(trade.price_cents)}</strong><span>{trade.sale_type === "secondary" ? `Resale · ${money(trade.fee_cents)} fee` : "Initial sale · no seller fee"}</span><span>{new Date(trade.created_at).toLocaleDateString("en-US")}</span></article>)}</div> : <div className="market-empty"><strong>No completed sales</strong><span>Sale prices and volume will appear after the first verified trade.</span></div>}</section>
      <section className="market-section glass market-activity"><div className="market-section-head"><div><span className="market-overline">SELLER ASKING PRICES</span><h2>Active listings</h2><p>{summary?.lowest_asking_cents == null ? "No active listings" : `Lowest asking price: ${money(summary.lowest_asking_cents)}`}</p></div><Link className="market-text-link" href="/marketplace">Open marketplace →</Link></div>{listings.length ? <div className="listing-table">{listings.map((listing) => <article className="portfolio-listing" key={listing.id}><span>Pixel #{String(listing.pixel_id).padStart(6, "0")}</span><strong className="financial-data">{money(listing.price_cents)}</strong><span>Asking price · listed {new Date(listing.created_at).toLocaleDateString("en-US")}</span></article>)}</div> : <div className="market-empty"><strong>No active listings</strong><span>Asking prices will appear here when members list pixels for sale.</span></div>}</section>
    </>}
    <p className="market-disclaimer">Demo marketplace · Test credits only. Asking prices do not represent completed sales or guaranteed value.</p></div></main>;
}

