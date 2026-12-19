"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {X} from "lucide-react";
import {formatPixelId} from "@/lib/marketplace/pixel-id";
import styles from "./active-listings.module.css";

export type ActiveListing={id:string;pixel_id:number;price_cents:number;created_at:string;x:number;y:number;color:string;username:string};
const money=(c:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(c/100);
type Props={listings:ActiveListing[];ownIds:Set<string>;signedIn:boolean;busy:boolean;onBuy:(pixel:number,id:string)=>void;onCancel:(id:string)=>void};
export default function ActiveListingCards({listings,ownIds,signedIn,busy,onBuy,onCancel}:Props){
  const [selected,setSelected]=useState<ActiveListing|null>(null);
  const dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLButtonElement|null>(null);
  useEffect(()=>{if(selected&&!dialog.current?.open)dialog.current?.showModal();},[selected]);
  function close(){dialog.current?.close();setSelected(null);requestAnimationFrame(()=>opener.current?.focus({preventScroll:true}));}
  return <>
    <div className={styles.grid}>{listings.map(listing=><button type="button" className={styles.card} key={listing.id} onClick={e=>{opener.current=e.currentTarget;setSelected(listing);}}>
      <span className={styles.preview} aria-hidden="true"><i style={{backgroundColor:listing.color}}/><small>{listing.x}, {listing.y}</small></span>
      <span className={styles.copy}><span className={styles.overline}>ACTIVE LISTING</span><strong>Pixel {formatPixelId(listing.pixel_id)}</strong><span className={styles.seller}>@{listing.username} · {listing.x}, {listing.y}</span></span>
      <span className={styles.price}>{money(listing.price_cents)}</span>
    </button>)}</div>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="listing-details-title" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
      {selected&&<div className={styles.body}>
        <button type="button" className={styles.close} aria-label="Close listing" onClick={close}><X size={20}/></button>
        <span className={styles.overline}>ACTIVE LISTING</span><h2 id="listing-details-title">Pixel {formatPixelId(selected.pixel_id)}</h2>
        <p>@{selected.username} · {selected.x}, {selected.y}</p><strong className={styles.detailPrice}>{money(selected.price_cents)}</strong>
        <div className={styles.detailActions}>
          <Link href={`/explore?pixel=${selected.pixel_id}`} onClick={close}>View on map</Link>
          {ownIds.has(selected.id)?<button disabled={busy} onClick={()=>{const id=selected.id;close();onCancel(id);}}>Cancel listing</button>
          :signedIn?<button disabled={busy} onClick={()=>{const {pixel_id,id}=selected;close();onBuy(pixel_id,id);}}>Buy pixel</button>
          :<Link href="/account-access/" onClick={close}>Sign in to buy</Link>}
        </div>
      </div>}
    </dialog>
  </>;
}
