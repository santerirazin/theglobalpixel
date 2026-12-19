"use client";
import {useEffect,useRef,useState,type MouseEvent} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowRight,Check,ShoppingBag,Tag,X} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
import {parsePixelId,parseUsdCents} from "@/lib/marketplace/forms";
import {formatPixelId,matchesPixelId} from "@/lib/marketplace/pixel-id";
import styles from "./marketplace-flows.module.css";

type OwnedPixel={id:number;x:number;y:number;status:string;color:string};
type Detail={pixel_id:number;x:number;y:number;status:string;is_mine:boolean};
type Created={id:string;pixel:number;price:number|null;active:boolean};
type Step="buy"|"buyId"|"choose"|"confirm"|"price"|"success"|"discard"|null;
const money=(c:number)=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(c/100);
const pixelLabel=formatPixelId;
const message=(e:unknown)=>e && typeof e==="object" && "message" in e && typeof e.message==="string"?e.message:"Something went wrong. Please try again.";
type Props={signedIn:boolean;ready:boolean;initialPixel:string;onListings:()=>void;onViewListing:(pixel:number)=>void;onCreated:()=>void};
export default function MarketplaceActions({signedIn,ready,initialPixel,onListings,onViewListing,onCreated}:Props) {
  const router=useRouter();
  const [step,setStep]=useState<Step>(null),[previous,setPrevious]=useState<Step>(null);
  const [id,setId]=useState(""),[price,setPrice]=useState(""),[selected,setSelected]=useState<Detail|null>(null);
  const [owned,setOwned]=useState<OwnedPixel[]>([]),[collection,setCollection]=useState<"idle"|"loading"|"ready"|"error">("idle");
  const [search,setSearch]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[created,setCreated]=useState<Created|null>(null);
  const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null),opener=useRef<HTMLButtonElement|null>(null);
  const lookupController=useRef<AbortController|null>(null),pending=useRef(false);
  const sellOpen=step==="choose"||step==="confirm"||step==="price"||(step==="discard"&&previous!==null&&previous!=="buy"&&previous!=="buyId");
  useEffect(()=>{
    const d=dialog.current;if(!d)return;
    if(step&&!d.open)d.showModal();
    if(step)heading.current?.focus();
  },[step]);
  useEffect(()=>{
    if(!sellOpen||!signedIn)return;
    const controller=new AbortController();setCollection("loading");
    async function load(){
      try {
        const {data,error:problem}=await createClient().rpc("my_owned_pixels").abortSignal(controller.signal);
        if(controller.signal.aborted)return;
        if(problem)throw problem;
        setOwned((data??[]) as OwnedPixel[]);setCollection("ready");
      }catch{if(!controller.signal.aborted){setOwned([]);setCollection("error");}}
    }
    void load();return ()=>controller.abort();
  },[sellOpen,signedIn]);
  useEffect(()=>()=>lookupController.current?.abort(),[]);
  function open(which:"buy"|"choose",event:MouseEvent<HTMLButtonElement>){
    opener.current=event.currentTarget;setError("");setId(which==="choose"?initialPixel:"");setPrice("");setSelected(null);setSearch("");setCreated(null);setPrevious(null);setStep(which);
  }
  function finish(){
    if(pending.current)return;
    lookupController.current?.abort();setBusy(false);dialog.current?.close();setStep(null);setPrevious(null);setError("");
    requestAnimationFrame(()=>opener.current?.focus({preventScroll:true}));
  }
  function closeRequested(){
    if(pending.current)return;
    if(step==="discard"){setStep(previous);setPrevious(null);return;}
    if((step==="choose"&&(id||selected))||step==="confirm"||step==="price"||(step==="buyId"&&id)){
      lookupController.current?.abort();setBusy(false);setPrevious(step);setStep("discard");return;
    }
    finish();
  }
  function go(next:Step){setError("");setStep(next);}
  function buyMap(pixel?:number) {
    finish();
    router.push("/explore/"+(pixel?"?pixel="+pixel:""));
  }
  function enterBuyId(e:React.FormEvent){
    e.preventDefault();const parsed=parsePixelId(id);
    if(parsed===null){setError("Enter a whole Pixel ID between 1 and 1,000,000.");return;}
    buyMap(parsed);
  }
  async function choosePixel(raw:string){
    const parsed=parsePixelId(raw);
    if(parsed===null){setError("Enter a whole Pixel ID between 1 and 1,000,000.");return;}
    lookupController.current?.abort();const controller=new AbortController();lookupController.current=controller;setBusy(true);setError("");
    try {
      const {data,error:problem}=await createClient().rpc("get_pixel_detail",{p_pixel_id:parsed}).abortSignal(controller.signal);
      if(controller.signal.aborted)return;
      if(problem)throw problem;
      const row=(data?.[0]??null) as Detail|null;
      if(!row)throw new Error("Pixel not found.");
      if(!row.is_mine)throw new Error("This pixel is not in your collection.");
      if(row.status!=="owned")throw new Error(row.status==="listed"?"This pixel is already listed.":"This pixel is not available for listing.");
      setId(String(parsed));setSelected(row);go("confirm");
    }catch(e){if(!controller.signal.aborted)setError(message(e));}
    finally{if(!controller.signal.aborted)setBusy(false);}
  }
  async function submit(e:React.FormEvent){
    e.preventDefault();if(pending.current||!selected)return;
    const cents=parseUsdCents(price);
    if(cents===null){setError("Enter a positive USD price with up to two decimal places.");return;}
    pending.current=true;setBusy(true);setError("");
    try {
      const db=createClient();
      const {data:detail,error:detailError}=await db.rpc("get_pixel_detail",{p_pixel_id:selected.pixel_id});
      if(detailError)throw detailError;
      const current=detail?.[0] as Detail|undefined;
      if(!current?.is_mine)throw new Error("This pixel is no longer in your collection.");
      if(current.status!=="owned")throw new Error("This pixel is already listed or unavailable.");
      const {data:listingId,error:problem}=await db.rpc("create_pixel_listing",{p_pixel_id:selected.pixel_id,p_price_cents:cents});
      if(problem)throw problem;
      if(typeof listingId!=="string"||!listingId)throw new Error("The listing could not be confirmed. Refresh Active Listings before retrying.");
      const result:Created={id:listingId,pixel:selected.pixel_id,price:null,active:false};
      setCreated(result);setStep("success");onCreated();
      void db.from("marketplace_listings").select("id,pixel_id,price_cents").eq("id",listingId).maybeSingle()
        .then(({data:listing})=>{if(listing)setCreated(old=>old?.id===listingId?{...old,price:listing.price_cents,active:true}:old);},()=>{});
    }catch(e){setError(message(e));}
    finally{pending.current=false;setBusy(false);}
  }
  const matches=owned.filter(p=>p.status==="owned"&&matchesPixelId(p.id,search)).slice(0,30);
  const title=step==="buy"?"Buy TGP":step==="buyId"?"Enter Pixel ID":step==="choose"?"Choose pixel that you want to sell":step==="confirm"?"Confirm pixel selection":step==="price"?"What price you want to set for that pixel?":step==="success"?"PIXEL SUCCESSFULLY LISTED":"Discard this draft?";
  return <>
    <div className={styles.actions}>
      <button className={styles.primary} onClick={e=>open("buy",e)}><ShoppingBag size={18}/> BUY TGP <ArrowRight size={16}/></button>
      <button className={styles.primary} onClick={e=>open("choose",e)}><Tag size={18}/> SELL TGP <ArrowRight size={16}/></button>
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="market-flow-title"
      onCancel={e=>{e.preventDefault();closeRequested();}}
      onClick={e=>{if(e.target===e.currentTarget)closeRequested();}}>
      {step&&<div className={styles.body}>
        <div className={styles.top}><span>{step==="buy"||step==="buyId"?"BUY TGP":step==="success"?"LISTING CREATED":"SELL TGP"}</span>
          <button type="button" className={styles.close} aria-label="Close dialog" disabled={busy&&pending.current} onClick={closeRequested}><X size={19}/></button></div>
        <h2 id="market-flow-title" ref={heading} tabIndex={-1}>{title}</h2>
        {error&&<p className={styles.error} role="alert">{error}</p>}
        {step==="buy"&&<div className={styles.options}>
          <button onClick={()=>buyMap()}><span><b>CHOOSE ON MAP</b><small>Explore available pixels on the global map.</small></span><ArrowRight size={17}/></button>
          <button onClick={()=>{setId("");go("buyId");}}><span><b>ENTER PIXEL ID</b><small>Go directly to a specific coordinate.</small></span><ArrowRight size={17}/></button>
          <button onClick={()=>{finish();onListings();}}><span><b>VIEW ACTIVE LISTINGS</b><small>Browse pixels currently offered for sale.</small></span><ArrowRight size={17}/></button>
        </div>}
        {step==="buyId"&&<form onSubmit={enterBuyId} className={styles.form}>
          <label>Pixel ID<input inputMode="numeric" value={id} onChange={e=>setId(e.target.value)} placeholder="1 – 1,000,000" autoFocus/></label>
          <div className={styles.footer}><button type="button" onClick={()=>go("buy")}>BACK</button><button className={styles.primary}>OPEN ON MAP</button></div>
        </form>}
        {step==="choose"&&(!signedIn?<div className={styles.form}><p>Sign in to select a pixel from your collection.</p><Link className={styles.primary} href="/account-access/">SIGN IN</Link></div>:<div className={styles.form}>
          <p>Enter an ID or choose an eligible pixel from your collection.</p>
          <form onSubmit={e=>{e.preventDefault();void choosePixel(id);}}>
            <label>Pixel ID<input inputMode="numeric" value={id} onChange={e=>setId(e.target.value)} placeholder="Enter Pixel ID"/></label>
            <button className={styles.primary} disabled={busy||!ready}>{busy?"Checking…":"CONTINUE"}</button>
          </form>
          <div className={styles.collection}><strong>Your collection</strong>
            <label>Find by ID<input inputMode="numeric" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Filter collection"/></label>
            {collection==="loading"?<p>Loading collection…</p>:collection==="error"?<p role="alert">Collection could not be loaded. You can enter an ID above.</p>:matches.length?
              <div className={styles.collectionList}>{matches.map(p=><button key={p.id} disabled={busy} onClick={()=>void choosePixel(String(p.id))}><span style={{background:p.color}}/>{pixelLabel(p.id)} <small>{p.x}, {p.y}</small><ArrowRight size={14}/></button>)}</div>:<p>No eligible pixels found in the loaded collection.</p>}
          </div>
        </div>)}
        {step==="confirm"&&selected&&<div className={styles.form}>
          <p>Confirm this is the pixel you want to list.</p>
          <dl className={styles.details}><div><dt>Pixel ID</dt><dd>{pixelLabel(selected.pixel_id)}</dd></div><div><dt>X</dt><dd>{selected.x}</dd></div><div><dt>Y</dt><dd>{selected.y}</dd></div><div><dt>Ownership</dt><dd>Owned by you</dd></div></dl>
          <div className={styles.footer}><button onClick={()=>go("choose")}>BACK</button><button className={styles.primary} onClick={()=>go("price")}>CONFIRM</button></div>
        </div>}
        {step==="price"&&selected&&<form className={styles.form} onSubmit={submit}>
          <p>{pixelLabel(selected.pixel_id)} · Asking price in demo USD credits.</p>
          <label>Selling price (USD)<input inputMode="decimal" value={price} onChange={e=>setPrice(e.target.value)} placeholder="e.g. 12.50" disabled={busy}/></label>
          <div className={styles.footer}><button type="button" disabled={busy} onClick={()=>go("confirm")}>BACK</button><button className={styles.primary} disabled={busy||!ready}>{busy?"Listing…":"LIST PIXEL"}</button></div>
        </form>}
        {step==="success"&&created&&<div className={styles.form}>
          <div className={styles.successIcon}><Check size={23}/></div>
          <p>Your pixel is now available for purchase on the TGP Marketplace.</p>
          <dl className={styles.details}><div><dt>Pixel ID</dt><dd>{pixelLabel(created.pixel)}</dd></div><div><dt>Selling price</dt><dd>{created.price===null?"Unavailable":money(created.price)}</dd></div><div><dt>Listing status</dt><dd>{created.active?"ACTIVE":"Created · details pending"}</dd></div></dl>
          <div className={styles.footer}><button onClick={finish}>BACK TO MARKETPLACE</button><button onClick={()=>{const pixel=created.pixel;finish();onViewListing(pixel);}}>VIEW MY LISTING</button><button className={styles.primary} onClick={()=>{setId("");setPrice("");setSelected(null);setSearch("");setCreated(null);setPrevious(null);go("choose");}}>LIST ANOTHER PIXEL</button></div>
        </div>}
        {step==="discard"&&<div className={styles.form}><p>Your current selection and entered values will be cleared.</p>
          <div className={styles.footer}><button onClick={()=>{setStep(previous);setPrevious(null);}}>KEEP EDITING</button><button className={styles.primary} onClick={finish}>DISCARD</button></div></div>}
      </div>}
    </dialog>
  </>;
}

