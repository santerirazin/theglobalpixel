"use client";

import ActiveListingCards, {type ActiveListing as Listing} from "./ActiveListingCards";
import {fetchListingPage} from "@/lib/marketplace/listing-pages";
import MarketplaceActions from "./MarketplaceActions";
import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const messageFrom = (error: unknown) => error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : error instanceof Error ? error.message : "Something went wrong. Please try again.";

export default function MarketplaceDashboard() {
  const [userId, setUserId] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [creditClaimed, setCreditClaimed] = useState(false);

  const [tradingReady, setTradingReady] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [ownListingIds, setOwnListingIds] = useState<Set<string>>(new Set());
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
      const [{ data: { user }, error: authError }, { data: settings, error: settingError }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("settings").select("key, value").in("key", ["primary_pixel_price_cents", "initial_demo_credit_cents"]),
      ]);
      if (authError) throw authError;
      if (settingError) throw settingError;
      setUserId(user?.id ?? null);
      const priceSetting = settings?.find((setting) => setting.key === "primary_pixel_price_cents");
      const creditSetting = settings?.find((setting) => setting.key === "initial_demo_credit_cents");

      setTradingReady(Number(priceSetting?.value ?? 0) > 0 && Number(creditSetting?.value ?? 0) > 0);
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
    <div className="marketplace-shell">
      <div className="tgp-page-heading"><h1>Marketplace</h1></div>
      <MarketplaceActions signedIn={Boolean(userId)} ready={tradingReady} initialPixel={initialPixel} onCreated={() => void load()} onViewListing={pixel => showListings(pixel)}/>
      {notice && <p className={`market-notice ${notice.kind}`} role="status">{notice.text}</p>}
      {!tradingReady && !loading && !notice && <p className="market-notice error" role="status">Trading is not enabled yet. Connect Supabase and run the Phase 4 migration from the project README.</p>}
      {userId && <section className="market-wallet"><div><span className="market-overline">Demo balance</span><strong className="financial-data">{balance === null ? "—" : money(balance)}</strong></div><div className="wallet-actions">{!creditClaimed && <button className="button" disabled={busy !== null || !tradingReady} onClick={claimCredits}>{busy === "credits" ? "Adding…" : "Claim demo credits"}</button>}</div></section>}
            <section className="market-section glass market-active-listings" id="active-listings" style={{scrollMarginTop:85}}>
        <div className="market-section-head"><div><span className="market-overline">SECONDARY MARKET</span><h2>Active listings</h2></div>
          <button className="icon-button" onClick={()=>void load()} aria-label="Refresh listings"><RefreshCw size={15}/></button>
        </div>
        <div className="market-filters"><label>Pixel ID<input value={filter} onChange={e=>setFilter(e.target.value.replace(/[^\d#]/g,"").slice(0,8))} placeholder="#000201"/></label></div>
        {listingLoading?<div className="market-empty">Loading listings…</div>:<>
          {listingError&&<p role="alert" className="market-notice error">{listingError}</p>}
          {listings.length>0?<ActiveListingCards listings={listings} ownIds={ownListingIds} signedIn={Boolean(userId)} busy={busy!==null} onBuy={buy} onCancel={cancelListing}/>
          :!listingError&&<div className="market-empty"><strong>{!isSupabaseConfigured()?"Listings unavailable":filter?"No matching listings":"No active listings"}</strong></div>}
          {hasMore&&<button className="button" disabled={loadingMore} onClick={()=>void loadMore()}>{loadingMore?"Loading…":"Load more"}</button>}
        </>}
      </section>

      <p className="tgp-market-note">Trading uses demo credits with no cash value.</p>    </div>
  </main>;
}

