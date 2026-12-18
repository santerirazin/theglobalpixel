"use client";

import Link from "next/link";
import FinancialPlot from "@/components/charts/FinancialPlot";
import { TrendBadge } from "@/components/charts/TrendBadge";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import AccountNav from "@/components/navigation/AccountNav";

type Pixel = { id: number; x: number; y: number; color: string; status: "available" | "owned" | "listed"; updated_at: string };
type Listing = { id: string; pixel_id: number; price_cents: number; created_at: string };
type Trade = { trade_id: string; pixel_id: number; side: "purchase" | "sale"; price_cents: number; fee_cents: number; created_at: string };
type History = { id: number; pixel_id: number; direction: "received" | "transferred"; previous_owner_exists: boolean; created_at: string };
type Summary = { owned_pixels: number; total_purchase_cost_cents: number; current_listings: number; demo_balance_cents: number };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function PortfolioDashboard() {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [pixels, setPixels] = useState<Pixel[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured()) { setError("Connect Supabase to view your collection."); setLoading(false); return; }
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      if (authError || !user) { router.replace("/welcome"); return; }
      const [summaryResult, pixelResult, listingResult, tradeResult, historyResult] = await Promise.all([
        supabase.rpc("portfolio_summary"),
        supabase.rpc("my_owned_pixels"),
        supabase.rpc("my_active_listings"),
        supabase.rpc("my_market_activity"),
        supabase.rpc("my_pixel_history"),
      ]);
      if (!active) return;
      const queryError = summaryResult.error ?? pixelResult.error ?? listingResult.error ?? tradeResult.error ?? historyResult.error;
      if (queryError) setError(queryError.message);
      else {
        setSummary(summaryResult.data?.[0] ?? null);
        setPixels(pixelResult.data ?? []);
        setListings(listingResult.data ?? []);
        setTrades(tradeResult.data ?? []);
        setHistory(historyResult.data ?? []);
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [router]);

  const purchases = trades.filter((trade) => trade.side === "purchase").slice(0, 20).reverse();
  const values = purchases.map(trade => trade.price_cents);
  const min = Math.min(...values); const max = Math.max(...values); const range = max - min || 1;


  return <main className="portfolio-page"><header className="profile-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><nav className="market-nav"><Link href="/marketplace">Marketplace</Link><AccountNav /></nav></header><div className="portfolio-shell"><div className="section-label">YOUR COLLECTION <span className="label-rule" /></div><h1>Collection</h1><p className="profile-intro">Your pixel collection and recorded marketplace activity.</p>
    {error && <p className="market-notice error" role="alert">{error}</p>}{loading ? <p className="portfolio-loading">Loading your collection…</p> : summary && <>
      <section className="portfolio-metrics"><article><span>Pixels owned</span><strong className="financial-data">{summary.owned_pixels.toLocaleString("en-US")}</strong></article><article><span>Total purchase cost</span><strong className="financial-data">{money(summary.total_purchase_cost_cents)}</strong></article><article><span>Demo balance</span><strong className="financial-data">{money(summary.demo_balance_cents)}</strong></article><article><span>Collection estimate</span><strong>Unavailable</strong><small>Reliable resale data is not available yet.</small></article></section>
      <div className="portfolio-grid"><section className="market-section glass"><div className="market-section-head"><div><span className="market-overline">COLLECTION</span><h2>Owned pixels</h2><p>Latest 200 pixels. Colors are saved for every visitor.</p></div><Link className="market-text-link" href="/explore">Open map →</Link></div>{pixels.length ? <div className="owned-pixel-grid">{pixels.map((pixel) => <Link className="owned-pixel" href={`/explore?pixel=${pixel.id}`} key={pixel.id}><span className="pixel-swatch" style={{ backgroundColor: pixel.color }} /><strong>#{String(pixel.id).padStart(6, "0")}</strong><small>{pixel.x}, {pixel.y} · {pixel.status}</small></Link>)}</div> : <div className="market-empty"><strong>No pixels owned yet</strong><span>Explore the map and buy a pixel with demo credits.</span><Link href="/marketplace">Open marketplace →</Link></div>}</section>
        <aside className="market-section glass"><div className="market-section-head"><div><span className="market-overline">PRICE HISTORY</span><h2>Recorded purchases</h2><div className="chart-trend"><TrendBadge kind="price" first={values.length ? values[0] : null} last={values.length ? values.at(-1) : null}/></div><p>Recent prices paid by this account.</p></div></div>{values.length >= 2 ? <div className="portfolio-chart"><FinancialPlot width={300} height={90} label="Recent purchase prices" points={purchases.map((t,i) => ({
          x: i*300/Math.max(1,purchases.length-1), y: 78-(t.price_cents-min)/range*62,
          label:new Date(t.created_at).toLocaleString("en-US"), value:money(t.price_cents),
        }))}/><div><span>{money(min)}</span><span>{money(max)}</span></div></div> : <div className="market-empty"><strong>Not enough purchase history</strong><span>A chart appears after two or more purchases.</span></div>}<div className="estimate-note">A collection value is unavailable. Asking prices are not completed sales.</div></aside></div>
      <section className="market-section glass portfolio-listings"><div className="market-section-head"><div><span className="market-overline">ON SALE</span><h2>Your active listings</h2></div><Link className="market-text-link" href="/marketplace">Manage listings →</Link></div>{listings.length ? <div className="listing-table">{listings.map((listing) => <article className="portfolio-listing" key={listing.id}><span>Pixel #{String(listing.pixel_id).padStart(6, "0")}</span><strong className="financial-data">{money(listing.price_cents)}</strong><span>Asking price</span></article>)}</div> : <div className="market-empty"><strong>No active listings</strong><span>Pixels you list for sale will appear here.</span></div>}</section>
      <div className="portfolio-grid"><section className="market-section glass"><div className="market-section-head"><div><span className="market-overline">PURCHASE HISTORY</span><h2>Transactions</h2></div><Link className="market-text-link" href="/statistics">View statistics →</Link></div>{trades.length ? <div className="listing-table">{trades.slice(0, 25).map((trade) => <article className="trade-row" key={trade.trade_id}><span>#{String(trade.pixel_id).padStart(6, "0")}</span><strong className="financial-data">{money(trade.price_cents)}</strong><span>{trade.side === "purchase" ? "Purchase" : `Sale · fee ${money(trade.fee_cents)}`}</span><span>{new Date(trade.created_at).toLocaleDateString("en-US")}</span></article>)}</div> : <div className="market-empty"><strong>No transactions yet</strong></div>}</section>
        <section className="market-section glass"><div className="market-section-head"><div><span className="market-overline">OWNERSHIP RECORD</span><h2>Pixel history</h2></div></div>{history.length ? <div className="listing-table">{history.slice(0, 25).map((item) => <article className="portfolio-listing" key={item.id}><span>Pixel #{String(item.pixel_id).padStart(6, "0")}</span><span>{item.direction === "received" ? item.previous_owner_exists ? "Purchased" : "Initial purchase" : "Transferred out"}</span><small>{new Date(item.created_at).toLocaleDateString("en-US")}</small></article>)}</div> : <div className="market-empty"><strong>No ownership changes recorded</strong></div>}</section></div>
    </>}
    <p className="market-disclaimer">Demo marketplace · Test credits only. Purchase cost is historical spending, not a realizable value.</p></div></main>;
}
