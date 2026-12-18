"use client";

import Link from "next/link";
import ListingDetails from "@/components/marketplace/ListingDetails";

import { ArrowDownUp, RefreshCw, Tag } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

type Listing = { id: string; pixel_id: number; price_cents: number; created_at: string; x: number; y: number; color: string; username: string };
type Trade = { id: string; pixel_id: number; price_cents: number; fee_cents: number; created_at: string; sale_type: "initial" | "secondary" };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const messageFrom = (error: unknown) => error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : error instanceof Error ? error.message : "Something went wrong. Please try again.";

function dollarsToCents(value: string) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export default function MarketplaceDashboard() {
  const [userId, setUserId] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [creditClaimed, setCreditClaimed] = useState(false);
  const [primaryPrice, setPrimaryPrice] = useState<number | null>(null);
  const [tradingReady, setTradingReady] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [ownListingIds, setOwnListingIds] = useState<Set<string>>(new Set());
  const [trades, setTrades] = useState<Trade[]>([]);
  const [pixelId, setPixelId] = useState("");
  const [price, setPrice] = useState("");
  const [filter, setFilter] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [coordinates, setCoordinates] = useState("");
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [availability, setAvailability] = useState<"all"|"buyable"|"mine">("all");
  const [sort, setSort] = useState<"price" | "recent">("recent");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (!isSupabaseConfigured()) throw new Error("Marketplace setup is incomplete. Connect Supabase and run the Phase 4 migration.");
      const supabase = createClient();
      const [{ data: { user }, error: authError }, { data: settings, error: settingError }, { data: listingRows, error: listingError }, { data: tradeRows, error: tradeError }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("settings").select("key, value").in("key", ["primary_pixel_price_cents", "initial_demo_credit_cents"]),
        supabase.from("marketplace_listings").select("id, pixel_id, x, y, color, username, price_cents, created_at").order("created_at", { ascending: false }).limit(100),
        supabase.from("public_market_activity").select("id, pixel_id, price_cents, fee_cents, created_at, sale_type").order("created_at", { ascending: false }).limit(20),
      ]);
      if (authError) throw authError;
      if (settingError || listingError || tradeError) throw settingError ?? listingError ?? tradeError;
      setUserId(user?.id ?? null);
      const priceSetting = settings?.find((setting) => setting.key === "primary_pixel_price_cents");
      const creditSetting = settings?.find((setting) => setting.key === "initial_demo_credit_cents");
      setPrimaryPrice(Number(priceSetting?.value ?? 0) || null);
      setTradingReady(Number(priceSetting?.value ?? 0) > 0 && Number(creditSetting?.value ?? 0) > 0);
      setTrades(tradeRows ?? []);
      if (user) {
        const { data: wallet, error: walletError } = await supabase.from("wallets").select("demo_balance_cents").eq("user_id", user.id).maybeSingle();
        if (walletError) throw walletError;
        setBalance(wallet?.demo_balance_cents ?? 0);
        const { data: ownListings, error: ownListingError } = await supabase.rpc("my_active_listings");
        if (ownListingError) throw ownListingError;
        setOwnListingIds(new Set((ownListings ?? []).map((listing) => listing.id)));
        const { data: claim } = await supabase.from("wallet_transactions").select("id").eq("user_id", user.id).eq("transaction_type", "demo_credit").is("reference_id", null).maybeSingle();
        setCreditClaimed(Boolean(claim));
      } else {
        setBalance(null);
        setCreditClaimed(false);
        setOwnListingIds(new Set());
      }
      setListings(listingRows ?? []);
    } catch (error) {
      setNotice({ kind: "error", text: messageFrom(error) });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const requestedPixel = new URLSearchParams(window.location.search).get("pixel");
    if (requestedPixel && /^\d{1,7}$/.test(requestedPixel) && Number(requestedPixel) <= 1000000) setPixelId(requestedPixel);
  }, []);

  const visibleListings = useMemo(() => listings.filter((listing) => {
    const idMatches = !filter || String(listing.pixel_id).includes(filter.trim());
    const maxCents = maxPrice ? dollarsToCents(maxPrice) : null;
    const priceMatches = maxCents === null || listing.price_cents <= maxCents;
    const minCents = minPrice ? dollarsToCents(minPrice) : null;
    const minMatches = minCents === null || listing.price_cents >= minCents;
    const coordinateMatches = !coordinates.trim() || (listing.x + "," + listing.y).includes(coordinates.replace(/\s/g, ""));
    return idMatches && priceMatches && minMatches && coordinateMatches && (availability==="all" || (availability==="mine" ? ownListingIds.has(listing.id) : !ownListingIds.has(listing.id)));
  }).sort((a, b) => sort === "price" ? a.price_cents - b.price_cents : Date.parse(b.created_at) - Date.parse(a.created_at)), [filter, listings, minPrice, maxPrice, coordinates, sort, availability, ownListingIds]);

  async function perform(action: string, operation: () => Promise<unknown>, success: string) {
    setBusy(action); setNotice(null);
    try { await operation(); setNotice({ kind: "success", text: success }); await load(); }
    catch (error) { setNotice({ kind: "error", text: messageFrom(error) }); }
    finally { setBusy(null); }
  }

  function claimCredits() {
    const supabase = createClient();
    void perform("credits", async () => { const { error } = await supabase.rpc("claim_demo_credits"); if (error) throw error; }, "Demo credits added to your wallet.");
  }

  function buy(id: number, tag: string) {
    if (!userId) { setNotice({ kind: "error", text: "Sign in to use demo credits." }); return; }
    const supabase = createClient();
    void perform(tag, async () => { const { data: pixel, error: pixelError } = await supabase.from("pixels").select("status").eq("id", id).maybeSingle(); if (pixelError) throw pixelError; if (!pixel) throw new Error("Pixel not found."); if (tag === "primary-buy" && pixel.status !== "available") throw new Error("This pixel is not open inventory. Buy it from its active listing instead."); const { error } = await supabase.rpc("purchase_pixel", { p_pixel_id: id, p_idempotency_key: crypto.randomUUID() }); if (error) throw error; }, `Pixel #${String(id).padStart(6, "0")} purchased with demo credits.`);
  }

  function createListing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = Number(pixelId);
    const cents = dollarsToCents(price);
    if (!Number.isInteger(id) || id < 1 || id > 1000000 || cents === null || cents < 1) { setNotice({ kind: "error", text: "Enter a valid pixel ID and price in USD." }); return; }
    const supabase = createClient();
    void perform("listing", async () => { const { error } = await supabase.rpc("create_pixel_listing", { p_pixel_id: id, p_price_cents: cents }); if (error) throw error; setPixelId(""); setPrice(""); }, "Your pixel is now listed in the marketplace.");
  }

  function cancelListing(id: string) {
    const supabase = createClient();
    void perform(id, async () => { const { error } = await supabase.rpc("cancel_pixel_listing", { p_listing_id: id }); if (error) throw error; }, "Listing cancelled. The pixel is back in your collection.");
  }

  return <main className="marketplace-page">
    {selectedListing && <ListingDetails listing={selectedListing} trades={trades} canBuy={Boolean(userId && tradingReady && !busy && !ownListingIds.has(selectedListing.id))} onClose={()=>setSelectedListing(null)} onBuy={()=>buy(selectedListing.pixel_id,selectedListing.id)} />}
    <header className="profile-header marketplace-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><nav className="market-nav"><Link href="/explore">Explore map</Link><Link href="/profile">Account</Link></nav></header>
    <div className="marketplace-shell">
      <div className="section-label">DEMO MARKET <span className="label-rule" /></div><h1>TGP Markets</h1><p className="marketplace-intro">Buy open pixels or browse member listings using test credits only. No real money is accepted.</p>
      {notice && <p className={`market-notice ${notice.kind}`} role="status">{notice.text}</p>}
      {!tradingReady && !loading && <p className="market-notice error" role="status">Trading is not enabled yet. Connect Supabase and run the Phase 4 migration from the project README.</p>}
      {!userId ? <section className="market-wallet"><div><span className="market-overline">DEMO WALLET</span><strong>Sign in to trade</strong><span>Demo credits are for testing and have no cash value.</span></div><Link className="button" href="/account-access">Sign in</Link></section> : <section className="market-wallet"><div><span className="market-overline">YOUR DEMO WALLET</span><strong className="financial-data">{balance === null ? "—" : money(balance)}</strong><span>Test credits · no cash value</span></div><div className="wallet-actions"><Link className="text-link" href="/profile">Account</Link>{!creditClaimed && <button className="button" disabled={busy !== null || !tradingReady} onClick={claimCredits}>{busy === "credits" ? "Adding…" : "Claim demo credits"}</button>}</div></section>}

      <section className="market-buy glass" id="trade"><div className="market-section-head"><div><span className="market-overline">PRIMARY MARKET</span><h2>Buy an open pixel</h2><p>Every unowned coordinate is available at the configured demo price.</p></div><div className="primary-price"><span>DEMO PRICE</span><strong className="financial-data">{primaryPrice ? money(primaryPrice) : "—"}</strong><span>per pixel</span></div></div><div className="buy-row"><label>Pixel ID<input inputMode="numeric" min="1" max="1000000" value={pixelId} onChange={(event) => setPixelId(event.target.value)} placeholder="e.g. 482019" /></label><button className="button" disabled={busy !== null || !userId || !pixelId || !tradingReady} onClick={() => buy(Number(pixelId), "primary-buy")}>{busy === "primary-buy" ? "Processing…" : "Buy pixel"}</button><Link className="market-text-link" href="/explore">Choose on the map →</Link></div></section>


      <section className="marketplace-columns"><div className="market-section glass"><div className="market-section-head"><div><span className="market-overline">SECONDARY MARKET</span><h2>Active listings</h2><p>Prices shown are seller asking prices.</p></div><button className="icon-button" onClick={() => void load()} aria-label="Refresh listings"><RefreshCw size={15} /></button></div><div className="market-filters"><label>Pixel ID<input value={filter} onChange={(event) => setFilter(event.target.value.replace(/\D/g, ""))} placeholder="Search ID" /></label><label>Coordinates<input value={coordinates} onChange={(event) => setCoordinates(event.target.value)} placeholder="e.g. 12, 48" /></label><label>Min price<input inputMode="decimal" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="Any price" /></label><label>Max price<input inputMode="decimal" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Any price" /></label><label>Availability<select value={availability} onChange={event=>setAvailability(event.target.value as "all"|"buyable"|"mine")}><option value="all">All active</option><option value="buyable">Available to buy</option><option value="mine">My listings</option></select></label><label>Sort<select value={sort} onChange={(event) => setSort(event.target.value as "price" | "recent")}><option value="recent">Recently listed</option><option value="price">Lowest price</option></select></label></div>{!loading && visibleListings.length > 0 && <div className="listing-ad-grid">{visibleListings.slice(0, 3).map((listing) => <button type="button" className="listing-ad-card" onClick={() => setSelectedListing(listing)} key={listing.id}><div className="listing-ad-preview"><span>ASSET RECORD</span><strong>#{String(listing.pixel_id).padStart(6,"0")}</strong><small>Coordinates {listing.x}, {listing.y}</small></div><div className="listing-ad-copy"><span className="market-overline">ACTIVE LISTING</span><strong>Pixel #{String(listing.pixel_id).padStart(6, "0")}</strong><small>@{listing.username} · Listed {new Date(listing.created_at).toLocaleDateString("en-US")}</small><span className="listing-ad-price">Asking price <b className="financial-data">{money(listing.price_cents)}</b></span></div></button>)}</div>}
          {loading ? <div className="market-empty">Loading verified listings…</div> : visibleListings.length ? <div className="listing-table"><div className="listing-row listing-labels"><span>PIXEL / COORDINATES</span><span>SELLER</span><span>ASKING PRICE</span><span /></div>{visibleListings.map((listing) => <article className="listing-row" key={listing.id}><span><button className="listing-id-button" onClick={()=>setSelectedListing(listing)}>#{String(listing.pixel_id).padStart(6, "0")}</button><small>Coordinates {listing.x}, {listing.y}</small><small>Listed {new Date(listing.created_at).toLocaleDateString("en-US")}</small></span><span>@{listing.username}</span><strong className="financial-data">{money(listing.price_cents)}</strong>{ownListingIds.has(listing.id) ? <button className="table-action" disabled={busy === listing.id} onClick={() => cancelListing(listing.id)}>{busy === listing.id ? "…" : "Cancel"}</button> : <button className="table-action" disabled={!userId || busy !== null} onClick={() => buy(listing.pixel_id, listing.id)}>{busy === listing.id ? "…" : "Buy"}</button>}</article>)}</div> : <div className="market-empty"><Tag size={18} /><strong>{listings.length ? "No listings match these filters" : "No active listings"}</strong><span>Completed sales and seller listings will appear here when available.</span></div>}
        </div>
        <aside className="market-section glass" id="sell"><div className="market-section-head"><div><span className="market-overline">SELL A PIXEL</span><h2>Create a listing</h2><p>Set an asking price for a pixel in your collection.</p></div></div><form className="listing-form" onSubmit={createListing}><label>Pixel ID<input inputMode="numeric" min="1" max="1000000" value={pixelId} onChange={(event) => setPixelId(event.target.value)} placeholder="Pixel you own" required /></label><label>Asking price (USD)<input inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="e.g. 12.50" required /></label><button className="button" disabled={!userId || !tradingReady || busy !== null}>{busy === "listing" ? "Publishing…" : "List pixel"}</button></form><div className="fee-note"><ArrowDownUp size={14} /><span>A 3% marketplace fee is deducted from completed secondary sales. You receive the remaining 97% in demo credits.</span></div></aside></section>

      <section className="market-section glass market-activity" id="activity"><div className="market-section-head"><div><span className="market-overline">VERIFIED TRANSACTIONS</span><h2>Recent sales</h2><p>Completed sales recorded by the database.</p></div><button className="icon-button" onClick={() => void load()} aria-label="Refresh sales"><RefreshCw size={15} /></button></div>{trades.length ? <div className="listing-table"><div className="trade-row trade-labels"><span>PIXEL</span><span>SALE PRICE</span><span>TYPE</span><span>DATE</span></div>{trades.map((trade) => <article className="trade-row" key={trade.id}><span>#{String(trade.pixel_id).padStart(6, "0")}</span><strong className="financial-data">{money(trade.price_cents)}</strong><span>{trade.sale_type === "secondary" ? `Resale · ${money(trade.fee_cents)} fee` : "Initial sale"}</span><span>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(trade.created_at))}</span></article>)}</div> : <div className="market-empty"><strong>No completed sales yet</strong><span>Sale history will show here after the first verified transaction.</span></div>}</section>

      <footer className="market-disclaimer">Pixel resale prices can rise or fall. An owner may earn a profit only if a completed resale price exceeds their costs; neither demand nor profit is guaranteed. Demo credits have no cash value and cannot be withdrawn.</footer>
    </div>
  </main>;
}
