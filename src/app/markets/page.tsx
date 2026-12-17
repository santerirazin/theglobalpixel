"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type Listing = { id: string; pixel_id: number; x: number; y: number; color: string; username: string; price_cents: number; created_at: string };
type Trade = { id: string; pixel_id: number; price_cents: number; created_at: string };
const usd = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function MarketsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [sales, setSales] = useState<Trade[]>([]);
  const [summary, setSummary] = useState<{ lowest_asking_cents: number | null; average_sale_cents: number | null; latest_sale_cents: number | null; completed_trades: number } | null>(null);
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("price-low");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setSearch(new URLSearchParams(window.location.search).get("search") ?? "");
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured()) { setError("Connect Supabase to view current market data."); setLoading(false); return; }
      const supabase = createClient();
      const [listingResult, saleResult, summaryResult] = await Promise.all([
        supabase.from("marketplace_listings").select("id,pixel_id,x,y,color,username,price_cents,created_at").order("price_cents").limit(1000),
        supabase.from("public_market_activity").select("id,pixel_id,price_cents,created_at").order("created_at", { ascending: false }).limit(5),
        supabase.rpc("market_summary"),
      ]);
      if (!active) return;
      const problem = listingResult.error ?? saleResult.error ?? summaryResult.error;
      if (problem) setError(problem.message);
      else { setListings(listingResult.data ?? []); setSales(saleResult.data ?? []); setSummary(summaryResult.data?.[0] ?? null); }
      setLoading(false);
    }
    void load(); return () => { active = false; };
  }, []);

  const visible = useMemo(() => listings.filter((item) => {
    const term = search.trim().toLowerCase();
    const id = !term || String(item.pixel_id).includes(term.replace(/^#/, "")) || `${item.x}, ${item.y}`.includes(term);
    const limit = maxPrice ? Number(maxPrice) * 100 : Infinity;
    return id && Number.isFinite(limit) ? item.price_cents <= limit : id;
  }).sort((a, b) => sort === "price-high" ? b.price_cents - a.price_cents : sort === "date-new" ? Date.parse(b.created_at) - Date.parse(a.created_at) : sort === "date-old" ? Date.parse(a.created_at) - Date.parse(b.created_at) : a.price_cents - b.price_cents), [listings, maxPrice, search, sort]);

  return <main className="market-workspace"><div className="page-heading"><div><div className="section-label">LIVE ORDER BOOK <span className="label-rule" /></div><h1>Markets</h1><p>Active seller asking prices and completed sales, shown separately.</p></div><Link className="button" href="/marketplace">Buy or list pixels</Link></div>
    {error && <p className="market-notice error" role="alert">{error}</p>}
    <div className="market-kpi-row"><article><span>Lowest active asking price</span><strong className="financial-data">{summary?.lowest_asking_cents == null ? "—" : usd(summary.lowest_asking_cents)}</strong><small>Seller listings · not completed sale</small></article><article><span>Latest executed sale</span><strong className="financial-data">{summary?.latest_sale_cents == null ? "—" : usd(summary.latest_sale_cents)}</strong><small>{sales[0] ? new Date(sales[0].created_at).toLocaleString("en-US") : "No completed sales"}</small></article><article><span>Historical average sale</span><strong className="financial-data">{summary?.completed_trades ? usd(Math.round(summary.average_sale_cents ?? 0)) : "—"}</strong><small>{summary?.completed_trades ?? 0} completed trades</small></article></div>
    <section className="market-section glass"><div className="market-section-head"><div><span className="market-overline">SECONDARY MARKET · ASKING PRICES</span><h2>Active pixel listings</h2><p>Every row is an active offer. Listing prices are not executed sale prices.</p></div><span className="market-row-count">{loading ? "Loading…" : `${visible.length} listings`}</span></div>
      <div className="market-table-filters"><label>Find pixel or coordinates<input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ID or X, Y" /></label><label>Maximum asking price (USD)<input type="number" min="0" step="0.01" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any" /></label><label>Sort by<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="price-low">Lowest price</option><option value="price-high">Highest price</option><option value="date-new">Recently listed</option><option value="date-old">Oldest listing</option></select></label></div>
      {loading ? <div className="market-empty">Loading verified listings…</div> : visible.length ? <div className="professional-table-wrap"><table className="professional-table"><thead><tr><th>PIXEL</th><th>COORDINATES</th><th>ASKING PRICE</th><th>STATUS</th><th>DATE LISTED</th><th /></tr></thead><tbody>{visible.map((row) => <tr key={row.id}><td><span className="table-pixel"><i style={{ backgroundColor: row.color }} />#{String(row.pixel_id).padStart(6, "0")}</span></td><td>{row.x}, {row.y}</td><td className="financial-data table-price">{usd(row.price_cents)}</td><td><span className="status-pill">Active offer</span></td><td>{new Date(row.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</td><td><Link className="table-view-link" href={`/marketplace?pixel=${row.pixel_id}`}>View / Buy</Link><Link className="table-map-link" href={`/explore?pixel=${row.pixel_id}`}>Map</Link></td></tr>)}</tbody></table></div> : <div className="market-empty"><strong>Not enough listing data yet</strong><span>There are no active pixel offers matching these filters.</span></div>}
    </section>
    <section className="market-section glass market-latest-sales"><div className="market-section-head"><div><span className="market-overline">EXECUTED TRANSACTIONS</span><h2>Recent sales</h2><p>Confirmed purchases from immutable transaction records.</p></div><Link href="/analytics" className="market-text-link">Analyze sales →</Link></div>{sales.length ? <div className="recent-sales-list">{sales.map((sale) => <article key={sale.id}><Link href={`/explore?pixel=${sale.pixel_id}`}>Pixel #{String(sale.pixel_id).padStart(6, "0")}</Link><strong className="financial-data">{usd(sale.price_cents)}</strong><time>{new Date(sale.created_at).toLocaleString("en-US")}</time></article>)}</div> : <div className="market-empty">No completed sales have been recorded yet.</div>}</section>
    <p className="market-disclaimer">All prices are USD test-credit amounts. Asking prices are offers; executed sales record completed transactions. Neither is a guaranteed valuation.</p>
  </main>;
}
