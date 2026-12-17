"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, CircleHelp, Compass, Layers3, Palette, ShieldCheck, ShoppingBag, X } from "lucide-react";
import AccountNav from "@/components/navigation/AccountNav";
import PixelMap from "@/components/pixel-map/PixelMap";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type MarketSummary = { completed_trades: number; total_volume_cents: number; average_sale_cents: number | null; latest_sale_cents: number | null; active_listings: number; lowest_asking_cents: number | null };
const lessons = [
  { title: "A shared digital canvas", text: "The Global Pixel is a finite online map made from one million unique coordinates.", icon: <Compass /> },
  { title: "Explore the map", text: "Drag to pan, pinch or scroll to zoom, then select a coordinate to inspect it.", icon: <ArrowUpRight /> },
  { title: "Select pixels", text: "Use the map controls to choose individual coordinates or a rectangular area.", icon: <Layers3 /> },
  { title: "Ownership", text: "A pixel's current owner is recorded in the marketplace database. Ownership describes this digital asset only.", icon: <ShieldCheck /> },
  { title: "Pixel colors", text: "Owners can save a color for their pixels. The selected color is shared with every visitor.", icon: <Palette /> },
  { title: "Buy and sell", text: "Use test credits to purchase open pixels, list owned pixels, or buy an active listing.", icon: <ShoppingBag /> },
  { title: "Your collection", text: "Portfolio shows your pixels, purchase history, active listings, and recorded ownership changes.", icon: <CircleHelp /> },
  { title: "Account and policies", text: "Account settings, help, and policy pages are always available from the account menu.", icon: <ShieldCheck /> },
];
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function HomeExperience() {
  const [userId, setUserId] = useState<string | null>(null);
  const [ownedCount, setOwnedCount] = useState<number | null>(null);
  const [market, setMarket] = useState<MarketSummary | null>(null);
  const [marketUnavailable, setMarketUnavailable] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      const startTutorial = new URLSearchParams(window.location.search).get("tutorial") === "1";
      if (!isSupabaseConfigured()) { setMarketUnavailable(true); if (startTutorial) setTutorialOpen(true); return; }
      const supabase = createClient();
      const [{ data: { user } }, { data: summary, error: summaryError }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.rpc("market_summary"),
      ]);
      if (!active) return;
      setUserId(user?.id ?? null);
      if (startTutorial) setTutorialOpen(true);
      setMarket(summary?.[0] ?? null);
      setMarketUnavailable(Boolean(summaryError));
      if (user) {
        const { data: portfolio } = await supabase.rpc("portfolio_summary");
        if (active) setOwnedCount(portfolio?.[0]?.owned_pixels ?? null);
        if (startTutorial && user.user_metadata?.tutorial_pending === true) setTutorialOpen(true);
      }
    }
    void load(); return () => { active = false; };
  }, []);

  async function closeTutorial() {
    setTutorialOpen(false);
    const supabase = isSupabaseConfigured() ? createClient() : null;
    if (supabase && userId) {
      const [{ error: metadataError }] = await Promise.all([
        supabase.auth.updateUser({ data: { tutorial_pending: false, tutorial_completed: true } }),
        supabase.from("user_settings").upsert({ user_id: userId, tutorial_completed: true }, { onConflict: "user_id" }),
      ]);
      if (metadataError) console.error("Could not save tutorial completion", metadataError.message);
    }
    const cleanUrl = new URL(window.location.href); cleanUrl.searchParams.delete("tutorial");
    window.history.replaceState({}, "", cleanUrl);
  }

  const lesson = lessons[tutorialStep];
  return <main className="home-dashboard">
    <header className="site-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><nav className="desktop-nav" aria-label="Main navigation"><Link className="active" href="/">Home</Link><Link href="/explore">Map</Link><Link href="/marketplace">Marketplace</Link><Link href="/about">About</Link><Link href="/help">Help</Link></nav><AccountNav /></header>
      <nav className="mobile-main-nav" aria-label="Main navigation"><Link href="/">Home</Link><Link href="/explore">Map</Link><Link href="/marketplace">Market</Link><Link href="/about">About</Link><Link href="/help">Help</Link></nav><div className="home-dashboard-shell"><section className="home-dashboard-top"><div><div className="eyebrow"><span className="live-dot" /> A FINITE MARKET FOR DIGITAL PIXELS</div><h1>One million<br /><span>tradable pixels.</span></h1><p>Own a unique coordinate, color it, and offer it for resale. If demand grows, its sale price could rise too—but prices and returns are never guaranteed. Trading currently uses test credits with no cash value.</p><div className="home-dashboard-actions"><Link className="button" href="/explore">Explore the map <ArrowRight size={16} /></Link><Link className="text-link" href="/marketplace">Open marketplace <ArrowUpRight size={15} /></Link></div></div><div className="home-quick-stats"><article><span>Your pixels</span><strong className="financial-data">{userId ? ownedCount === null ? "—" : ownedCount.toLocaleString("en-US") : "Sign in"}</strong><small>{userId ? "Current collection" : "Sign in to view your collection"}</small></article><article><span>Lowest active asking price</span><strong className="financial-data">{marketUnavailable ? "Unavailable" : market?.lowest_asking_cents == null ? "No active listings" : money(market.lowest_asking_cents)}</strong><small>Current seller listings · test credits only</small></article></div></section>
      <section className="home-map-section"><div className="home-section-head"><div><div className="section-label">THE PIXEL UNIVERSE <span className="label-rule" /></div><h2>Explore the map</h2></div><Link className="text-link" href="/explore">Open full map <ArrowUpRight size={14} /></Link></div><PixelMap /></section>
      <section className="home-bottom-links"><Link className="home-feature-card feature-pink" href="/about"><span className="feature-art"><i /><i /><i /><i /><i /><i /></span><span><strong>A canvas made of coordinates</strong><small>See how the universe, pixels, and ownership work.</small></span><ArrowRight size={17} /></Link><Link className="home-feature-card feature-lavender" href="/analytics"><span className="feature-art feature-art-blue"><i /><i /><i /><i /><i /><i /></span><span><strong>Analyze verified market activity</strong><small>Review actual executed sales and historical volume.</small></span><ArrowRight size={17} /></Link></section>
      <footer className="footer home-footer"><Link className="footer-brand" href="/">THE GLOBAL PIXEL</Link><span>Demo marketplace · Test credits only</span><Link href="/policies">Policies</Link><Link href="/help?tutorial=1">Tutorial</Link></footer>
    </div>
    {tutorialOpen && <div className="tutorial-backdrop" role="presentation"><section className="tutorial-modal" role="dialog" aria-modal="true" aria-labelledby="tutorial-title"><button className="tutorial-close" onClick={closeTutorial} aria-label="Skip tutorial"><X size={18} /></button><div className="tutorial-art" aria-hidden="true">{lesson.icon}<div className="tutorial-mini-grid">{Array.from({ length: 49 }, (_, index) => <i key={index} className={(index + tutorialStep * 5) % 11 < 2 ? "colored" : ""} />)}</div></div><div className="tutorial-step-label">GETTING STARTED · {String(tutorialStep + 1).padStart(2, "0")} / {String(lessons.length).padStart(2, "0")}</div><h2 id="tutorial-title">{lesson.title}</h2><p>{lesson.text}</p><div className="tutorial-progress" aria-label={`Step ${tutorialStep + 1} of ${lessons.length}`}>{lessons.map((item, index) => <i key={item.title} className={index === tutorialStep ? "active" : index < tutorialStep ? "complete" : ""} />)}</div><div className="tutorial-actions"><button className="tutorial-secondary" onClick={closeTutorial}>Skip</button><div>{tutorialStep > 0 && <button className="tutorial-secondary" onClick={() => setTutorialStep((step) => step - 1)}>Back</button>}{tutorialStep < lessons.length - 1 ? <button className="button" onClick={() => setTutorialStep((step) => step + 1)}>Next <ArrowRight size={15} /></button> : <button className="button" onClick={closeTutorial}>Finish</button>}</div></div></section></div>}
  </main>;
}
