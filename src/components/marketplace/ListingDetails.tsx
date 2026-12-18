"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import type { PublicListing } from "@/components/markets/usePublicListings";

type Sale = { id:string; pixel_id:number; price_cents:number; created_at:string };
const money=(cents:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100);
export default function ListingDetails({ listing, trades, canBuy, onBuy, onClose }: {
  listing:PublicListing; trades:Sale[]; canBuy:boolean; onBuy:()=>void; onClose:()=>void;
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [closing,setClosing]=useState(false);
  useEffect(()=>{
    const el=dialog.current;
    el?.showModal();
    return ()=>{if(el?.open) el.close();};
  },[]);
  useEffect(()=>{
    if(!closing) return;
    const timer=window.setTimeout(onClose,window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:180);
    return ()=>window.clearTimeout(timer);
  },[closing,onClose]);
  const history=trades.filter(t=>t.pixel_id===listing.pixel_id);
  return <dialog ref={dialog} className={"listing-detail-dialog "+(closing?"is-closing":"")} onCancel={e=>{e.preventDefault();setClosing(true);}} onClick={e=>{if(e.target===e.currentTarget) setClosing(true);}} aria-labelledby="listing-detail-title">
    <div className="listing-detail-head"><div><span className="finance-kicker">ACTIVE LISTING</span><h2 id="listing-detail-title">Pixel #{String(listing.pixel_id).padStart(6,"0")}</h2></div>
      <button className="icon-button" aria-label="Close listing details" onClick={()=>setClosing(true)}><X size={20}/></button></div>
    <div className="listing-detail-preview" style={{backgroundColor:listing.color}} aria-label="Saved pixel color"/>
    <dl><div><dt>Coordinates</dt><dd>{listing.x}, {listing.y}</dd></div><div><dt>Seller</dt><dd>@{listing.username}</dd></div>
      <div><dt>Asking price</dt><dd>{money(listing.price_cents)}</dd></div><div><dt>Listed</dt><dd>{new Date(listing.created_at).toLocaleDateString("en-US")}</dd></div></dl>
    <h3>Recent price history</h3>
    {history.length ? history.map(t=><div className="device-row" key={t.id}><span>{new Date(t.created_at).toLocaleDateString("en-US")}</span><b>{money(t.price_cents)}</b></div>) : <p>No matching sale in the recent transaction history.</p>}
    <div className="listing-detail-actions"><Link className="finance-secondary" href={"/explore?pixel="+listing.pixel_id} onClick={onClose}>Open on map</Link>
      <button className="finance-primary" disabled={!canBuy} onClick={()=>{onClose();onBuy();}}>Buy with demo credits</button></div>
  </dialog>;
}