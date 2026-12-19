"use client";

import Link from "next/link";
import ActiveListingCards, {type ActiveListing as Listing} from "./ActiveListingCards";
import {fetchListingPage} from "@/lib/marketplace/listing-pages";
import MarketplaceActions from "./MarketplaceActions";
import { RefreshCw, Tag } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

type Trade = { id: string; pixel_id: number; price_cents: number; fee_cents: number; created_at: string; sale_type: "initial" | "secondary" };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const messageFrom = (error: unknown) => error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : error instanceof Error ? error.message : "Something went wrong. Please try again.";

export default function MarketplaceDashboard() {
  const [userId, setUserId] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [creditClaimed, setCreditClaimed] = useState(false);

  const [tradingReady, setTradingReady] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [ownListingIds, setOwnListingIds] = useState<Set<string>>(new Set());
  const [trades, setTrades] = useState<Trade[]>([]);
  const [initialPixel, setInitialPixel] = useState("");

  const [filter, setFilter] = useState("");
  const [listingRevision,setListingRevision]=useState(0);
  const [listingLoading,setListingLoading]=useState(true);
  const [listingError,setListingError]=useState("");
  const [hasMore,setHasMore]=useState(false);
  const [loadingMore,setLoadingMore]=useState(false);
  const moreController=useRef<AbortController|null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (!isSupabaseConfigured()) throw new Error("Marketplace setup is incomplete. Connect Supabase and run the Phase 4 migration.");
      const supabase = createClient();
      const [{ data: { user }, error: authError }, { data: settings, error: settingError }, { data: tradeRows, error: tradeError }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("settings").select("key, value").in("key", ["primary_pixel_price_cents", "initial_demo_credit_cents"]),
        supabase.from("public_market_activity").select("id, pixel_id, price_cents, fee_cents, created_at, sale_type").order("created_at", { ascending: false }).limit(20),
      ]);
      if (authError) throw authError;
      if (settingError || tradeError) throw settingError ?? tradeError;
      setUserId(user?.id ?? null);
      const priceSetting = settings?.find((setting) => setting.key === "primary_pixel_price_cents");
      const creditSetting = settings?.find((setting) => setting.key === "initial_demo_credit_cents");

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
    } catch (error) {
      setNotice({ kind: "error", text: messageFrom(error) });
    } finally { setLoading(false); setListingRevision(v=>v+1); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const requestedPixel = new URLSearchParams(window.location.search).get("pixel");
    if (requestedPixel && /^\d{1,7}$/.test(requestedPixel) && Number(requestedPixel) >= 1 && Number(requestedPixel) <= 1000000) {
      setInitialPixel(requestedPixel); setFilter(requestedPixel);
    }
  }, []);

  useEffect(()=>{
    const controller=new AbortController();
    moreController.current?.abort();setLoadingMore(false);
    setListingLoading(true);setListingError("");setHasMore(false);setListings([]);
    const timer=window.setTimeout(async()=>{
      if(!isSupabaseConfigured()){setListingLoading(false);return;}
      try{
        const rows=await fetchListingPage(filter,0,controller.signal);
        if(!controller.signal.aborted){setListings(rows);setHasMore(rows.length===100);}
      }catch(error){if(!controller.signal.aborted)setListingError(messageFrom(error));}
      finally{if(!controller.signal.aborted)setListingLoading(false);}
    },250);
    return ()=>{window.clearTimeout(timer);controller.abort();moreController.current?.abort();};
  },[filter,listingRevision]);

  async function loadMore(){
    if(loadingMore)return;
    const controller=new AbortController();moreController.current=controller;setLoadingMore(true);
    try{
      const rows=await fetchListingPage(filter,listings.length,controller.signal);
      if(!controller.signal.aborted){setListings(old=>[...old,...rows.filter(row=>!old.some(item=>item.id===row.id))]);setHasMore(rows.length===100);}
    }catch(error){if(!controller.signal.aborted)setListingError(messageFrom(error));}
    finally{if(!controller.signal.aborted)setLoadingMore(false);}
  }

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

  function showListings(pixel?:number) {
    setFilter(pixel === undefined ? "" : String(pixel));

    requestAnimationFrame(()=>document.getElementById("active-listings")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth",block:"start"}));
  }
  function cancelListing(id: string) {
    const supabase = createClient();
    void perform(id, async () => { const { error } = await supabase.rpc("cancel_pixel_listing", { p_listing_id: id }); if (error) throw error; }, "Listing cancelled. The pixel is back in your collection.");
  }

  return <main className="marketplace-page">
    <header className="profile-header marketplace-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><nav className="market-nav"><Link href="/explore">Explore map</Link><Link href="/profile">Account</Link></nav></header>
    <div className="marketplace-shell">
      <div className="section-label">DEMO MARKETPLACE <span className="label-rule" /></div><h1>Pixels, exchanged.</h1><p className="marketplace-intro">Buy open pixels or browse member listings using test credits only. No real money is accepted.</p>
      <MarketplaceActions signedIn={Boolean(userId)} ready={tradingReady} initialPixel={initialPixel} onCreated={() => void load()} onListings={() => showListings()} onViewListing={pixel => showListings(pixel)}/>
      {notice && <p className={`market-notice ${notice.kind}`} role="status">{notice.text}</p>}
      {!tradingReady && !loading && !notice && <p className="market-notice error" role="status">Trading is not enabled yet. Connect Supabase and run the Phase 4 migration from the project README.</p>}
      {!userId ? <section className="market-wallet"><div><span className="market-overline">YOUR DEMO WALLET</span><strong>Sign in to trade</strong><span>Demo credits are for testing and have no cash value.</span></div><Link className="button" href="/account-access/">Sign in</Link></section> : <section className="market-wallet"><div><span className="market-overline">YOUR DEMO WALLET</span><strong className="financial-data">{balance === null ? "—" : money(balance)}</strong><span>Test credits · no cash value</span></div><div className="wallet-actions"><Link className="text-link" href="/profile">Account</Link>{!creditClaimed && <button className="button" disabled={busy !== null || !tradingReady} onClick={claimCredits}>{busy === "credits" ? "Adding…" : "Claim demo credits"}</button>}</div></section>}

            <section className="market-section glass market-active-listings" id="active-listings" style={{scrollMarginTop:85}}>
        <div className="market-section-head"><div><span className="market-overline">SECONDARY MARKET</span><h2>Active listings</h2></div>
          <button className="icon-button" onClick={()=>void load()} aria-label="Refresh listings"><RefreshCw size={15}/></button>
        </div>
        <div className="market-filters"><label>Pixel ID<input value={filter} onChange={e=>setFilter(e.target.value.replace(/[^\d#]/g,"").slice(0,8))} placeholder="#000201"/></label></div>
        {listingLoading?<div className="market-empty">Loading listings…</div>:<>
          {listingError&&<p role="alert" className="market-notice error">{listingError}</p>}
          {listings.length>0?<ActiveListingCards listings={listings} ownIds={ownListingIds} signedIn={Boolean(userId)} busy={busy!==null} onBuy={buy} onCancel={cancelListing}/>
          :!listingError&&<div className="market-empty"><Tag size={18}/><strong>{filter?"No matching listings":"No active listings"}</strong></div>}
          {hasMore&&<button className="button" disabled={loadingMore} onClick={()=>void loadMore()}>{loadingMore?"Loading…":"Load more"}</button>}
        </>}
      </section>

      <section className="market-section glass market-activity" id="activity"><div className="market-section-head"><div><span className="market-overline">VERIFIED TRANSACTIONS</span><h2>Recent sales</h2><p>Completed sales recorded by the database.</p></div><button className="icon-button" onClick={() => void load()} aria-label="Refresh sales"><RefreshCw size={15} /></button></div>{trades.length ? <div className="listing-table"><div className="trade-row trade-labels"><span>PIXEL</span><span>SALE PRICE</span><span>TYPE</span><span>DATE</span></div>{trades.map((trade) => <article className="trade-row" key={trade.id}><span>#{String(trade.pixel_id).padStart(6, "0")}</span><strong className="financial-data">{money(trade.price_cents)}</strong><span>{trade.sale_type === "secondary" ? `Resale · ${money(trade.fee_cents)} fee` : "Initial sale"}</span><span>{new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(trade.created_at))}</span></article>)}</div> : <div className="market-empty"><strong>No completed sales yet</strong><span>Sale history will show here after the first verified transaction.</span></div>}</section>

      <footer className="market-disclaimer">Pixel resale prices can rise or fall. An owner may earn a profit only if a completed resale price exceeds their costs; neither demand nor profit is guaranteed. Demo credits have no cash value and cannot be withdrawn.</footer>
    </div>
  </main>;
}

