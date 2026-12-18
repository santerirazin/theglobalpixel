"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import SalesChart from "@/components/charts/SalesChart";
import { TrendBadge } from "@/components/charts/TrendBadge";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type PricePoint = { time: number; cents: number };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function HomeExperience() {
  const [points, setPoints] = useState<PricePoint[]>([]);
  const [balance, setBalance] = useState<number | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [hover, setHover] = useState(1);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured()) { setLoaded(true); return; }
      const db = createClient();
      const [settings, available, listings, summary, user] = await Promise.all([
        db.from("settings").select("value").eq("key", "primary_pixel_price_cents").maybeSingle(),
        db.from("pixels").select("id").eq("status", "available").limit(1),
        db.from("marketplace_listings").select("price_cents,created_at").order("created_at", { ascending: true }).limit(1000),
        db.rpc("market_summary"),
        db.auth.getUser(),
      ]);
      if (!active) return;
      const primary = Number(settings.data?.value);
      const offers = listings.data ?? [];
      const now = Date.now();
      if (!available.error && available.data?.length && primary > 0) setPoints([{ time: now, cents: primary }]);
      else if (!available.error && !summary.error && summary.data?.[0]?.lowest_asking_cents != null) {
        let lowest = Infinity;
        const history: PricePoint[] = [];
        for (const offer of listings.error ? [] : offers) {
          if (offer.price_cents < lowest) {
            lowest = offer.price_cents;
            history.push({ time: Date.parse(offer.created_at), cents: lowest });
          }
        }
        history.push({ time: now, cents: summary.data[0].lowest_asking_cents });
        setPoints(history);
      }
      setSignedIn(Boolean(user.data.user));
      setLoaded(true);
      if (user.data.user) {
        const wallet = await db.rpc("portfolio_summary");
        if (active) setBalance(wallet.data?.[0]?.demo_balance_cents ?? null);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const current = points.at(-1)?.cents;
  const max = Math.max(...points.map(p => p.cents), 1);
  const min = Math.min(...points.map(p => p.cents), max);
  const start = points[0]?.time ?? 0;
  const end = points.at(-1)?.time ?? 0;
  const coords = points.length === 1 ? [{ x: 0, y: 120 }, { x: 800, y: 120 }] :
    points.map(p => ({ x: (p.time - start) / Math.max(end - start, 1) * 800, y: 210 - (p.cents - min) / Math.max(max - min, 1) * 180 }));
  const line = coords.flatMap((p, index) => index ? [{ x: p.x, y: coords[index - 1].y }, p] : [p]);
  const x = Math.max(0, Math.min(800, hover * 800));
  const point = points.reduce<PricePoint | undefined>((last, p) => p.time <= start + hover * (end - start) ? p : last, points[0]);

  return <main className="home-dashboard">
    <div className="home-dashboard-shell">
      <section className="home-price-panel">
        <div className="section-label">PIXEL PRICE</div><div className="chart-trend"><TrendBadge kind="price" first={points[0]?.cents} last={current}/></div>
        <h1>{current != null ? money(current) : "—"}</h1>
        <p>{!loaded ? "Loading price…" : current == null ? "Price unavailable" : "Current purchase price · test credits"}</p>
        {points.length > 0 && <div className="home-price-chart"
          onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(1, (e.clientX-r.left)/r.width))); }}
          onPointerLeave={() => setHover(1)} onPointerDown={e => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(1, (e.clientX-r.left)/r.width))); }}>
          <div className="price-hover-label">{point && money(point.cents)}</div>
          <svg viewBox="0 0 800 240" preserveAspectRatio="none" role="img" aria-label="Current pixel price and prices of active offers">
            {[30,90,150,210].map(y => <line key={y} x1="0" x2="800" y1={y} y2={y} stroke="currentColor" opacity=".12" />)}
            <polyline points={line.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#438be8" strokeWidth="3" vectorEffect="non-scaling-stroke" />
            <line x1={x} x2={x} y1="0" y2="240" stroke="currentColor" opacity=".5" />
          </svg>
        </div>}
        <small>Open pixels use the primary price. When sold out, the chart uses the lowest current asking price. Earlier points reflect currently active offers.</small>
      </section>
      <section className="home-dashboard-top">
        <div><div className="section-label">THE GLOBAL PIXEL</div><h2>Trade digital pixels</h2>
          <div className="home-dashboard-actions"><Link className="button" href="/explore"><ArrowDownLeft size={18}/> Buy pixels</Link><Link className="button" href="/marketplace"><ArrowUpRight size={18}/> Sell pixels</Link><Link className="button" href="/collection">See my collection</Link></div>
        </div>
        <div className="home-quick-stats"><article><span>Your balance</span><strong>{balance != null ? money(balance) : signedIn ? "—" : "Sign in"}</strong><small>Demo credits</small></article></div>
      </section>
      <SalesChart />
      <section className="home-about"><div className="section-label">ABOUT THE PROJECT</div><h2>One million digital pixels</h2>
        <p>Each pixel has a permanent position and an owner. Buy available pixels, list your own for sale, and follow prices. A resale may bring a profit after fees if demand grows. Prices can also fall and sales are never guaranteed.</p>
        <p>Trading currently uses demo credits with no cash value.</p><Link className="text-link" href="/about">Learn more <ArrowUpRight size={16}/></Link>
      </section>
      <footer className="footer home-footer"><span>THE GLOBAL PIXEL</span><Link href="/policies">Policies</Link><Link href="/help">Help</Link></footer>
    </div>
  </main>;
}

