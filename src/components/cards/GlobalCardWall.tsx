"use client";

import {useCallback, useEffect, useMemo, useRef, useState, type FormEvent} from "react";
import Image from "next/image";
import {ArrowUpRight, Check, Search, X} from "lucide-react";
import {EMPTY_WALL, type LocalCard, type LocalWall} from "@/lib/cards/local-store";
import {readSharedCards, readSharedImage, publishSharedCard, updateSharedCard, createEditingCode} from "@/lib/cards/shared-store";
import {createClient} from "@/lib/supabase/client";
import {CARD_PRICE_CENTS} from "@/lib/cards/wall-state";
import {parseCardNumber} from "@/lib/cards/geometry";
import {makeSampleCards} from "@/lib/cards/sample-cards";
import WallCamera, {type WallControls} from "./WallCamera";
import CardEditor, {dollars} from "./CardEditor";
import CountryFlag from "./CountryFlag";
import styles from "./wall.module.css";

type Info = "About" | "Terms" | "Privacy" | "Contact";
const infoCopy:Record<Info,string> = {
  About:"The Global Card Wall is a digital wall of 10,000 numbered places. Choose an available card, add your image and share the details you want visitors to see.",
  Terms:"A card costs $5.00 in this prototype. Each numbered card can be purchased once, and each saved edit costs $1.00. Payments are simulated; no money is collected.",
  Privacy:"Published cards are stored in the shared wall and can be viewed on other devices. Only include information you want to display publicly.",
  Contact:"This prototype does not have a contact service yet. You can find the project and its development history on GitHub."
};

function CardDetail({card,sample,preview,onEdit}:{card:LocalCard;sample:boolean;preview:boolean;onEdit:()=>void}) {
  const [url,setUrl]=useState("");
  useEffect(()=>{
    let active=true;
    let objectUrl="";
    const show=(image:Blob)=>{if(!active)return; if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=URL.createObjectURL(image);setUrl(objectUrl);};
    show(card.image);
    if(!sample&&!preview)void readSharedImage(card.id).then(show).catch(()=>{});
    return ()=>{active=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[card.image,card.id,sample,preview]);
  return <div className={styles.detail}>
    {url&&<div className={styles.previewLarge}><Image src={url} alt={card.name} fill unoptimized/></div>}
    <h3>{card.name}</h3>
    {card.country&&<CountryFlag key={card.country} code={card.country}/>}
    {card.information&&<p className={styles.detailText}>{card.information}</p>}
    {card.links.length>0&&<div className={styles.detailLinks}>{card.links.map((link,index)=><a key={index} href={link.url} target="_blank" rel="noopener noreferrer">{link.label||link.url} <ArrowUpRight size={14}/></a>)}</div>}
    {sample?<p className={styles.muted}>Sample card</p>:<button className={styles.secondary} onClick={onEdit}>Edit card</button>}
  </div>;
}

function InfoDialog({section,onClose,onSamples,sampleMode}:{section:Info;onClose:()=>void;onSamples:()=>void;sampleMode:boolean}) {
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=dialog.current;el?.showModal();return ()=>el?.close();},[]);
  return <dialog ref={dialog} className={styles.dialog} onCancel={e=>{e.preventDefault();onClose();}}>
    <div className={styles.dialogHead}><h2>{section}</h2><button className={styles.iconButton} onClick={onClose} aria-label="Close"><X size={20}/></button></div>
    <div className={styles.form}><p className={styles.detailText}>{infoCopy[section]}</p>
      {section==="About"&&<button className={styles.secondary} onClick={onSamples}>{sampleMode?"Hide sample cards":"Preview sample cards"}</button>}
      {section==="Contact"&&<a className={styles.secondary} href="https://github.com/santerirazin/theglobalpixel" target="_blank" rel="noopener noreferrer">Open project on GitHub <ArrowUpRight size={15}/></a>}
    </div>
  </dialog>;
}

export default function GlobalCardWall() {
  const [wall,setWall]=useState<LocalWall>(EMPTY_WALL);
  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState("");
  const [selected,setSelected]=useState<number|null>(null);
  const [editor,setEditor]=useState<"purchase"|"edit"|null>(null);
  const [editCard,setEditCard]=useState<LocalCard|null>(null);
  const [verifyCard,setVerifyCard]=useState<LocalCard|null>(null);
  const [editCode,setEditCode]=useState("");
  const [editSession,setEditSession]=useState("");
  const [verifyError,setVerifyError]=useState("");
  const [verifying,setVerifying]=useState(false);
  const [previewId,setPreviewId]=useState<number|null>(null);
  const [success,setSuccess]=useState("");
  const [query,setQuery]=useState("");
  const [searchError,setSearchError]=useState("");
  const [searchStatus,setSearchStatus]=useState("");
  const [choosing,setChoosing]=useState(false);
  const [info,setInfo]=useState<Info|null>(null);
  const [samples,setSamples]=useState<LocalCard[]>([]);
  const [sampleMode,setSampleMode]=useState(false);
  const searchInput=useRef<HTMLInputElement>(null);
  const camera=useRef<WallControls>(null);
  const verifyDialog=useRef<HTMLDialogElement>(null);
  const cards=useMemo(()=>sampleMode?[...wall.cards,...samples.filter(s=>!wall.cards.some(c=>c.id===s.id))]:wall.cards,[wall.cards,samples,sampleMode]);
  const selectedCard=cards.find(card=>card.id===selected);
  const isSample=!!selectedCard&&!wall.cards.some(card=>card.id===selectedCard.id);
  useEffect(()=>{
    if(verifyCard&&!verifyDialog.current?.open)verifyDialog.current?.showModal();
    else if(!verifyCard&&verifyDialog.current?.open)verifyDialog.current.close();
  },[verifyCard]);

  function search(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result=parseCardNumber(query);
    if(result.id===undefined){setSearchError(result.error);return;}
    setSearchError("");setSelected(null);setChoosing(false);
    setSearchStatus("Navigating to card "+result.id.toLocaleString("en-US")+".");
    if(window.matchMedia("(pointer: coarse)").matches)searchInput.current?.blur();
    camera.current?.focusCard(result.id);
  }
  useEffect(()=>{
    let active=true;
    const refresh=()=>void readSharedCards().then(cards=>{if(active){setWall({...EMPTY_WALL,cards});setLoaded(true);setError("");}})
      .catch(()=>{if(active){setLoaded(true);setError("Shared wall unavailable. Check the Supabase connection and migration.");}});
    refresh();window.addEventListener("focus",refresh);
    const timer=window.setInterval(refresh,60000);
    return ()=>{active=false;window.clearInterval(timer);window.removeEventListener("focus",refresh);};
  },[]);
  useEffect(()=>{
    if(!success)return;
    const timer=window.setTimeout(()=>setSuccess(""),3500);
    return ()=>window.clearTimeout(timer);
  },[success]);
  const save=useCallback(async(card:LocalCard)=>{
    if(editor==="edit") {
      if(!editSession)throw new Error("Verify your editing code again.");
      const cards=await updateSharedCard(card,editSession);
      setWall({...EMPTY_WALL,cards});setEditor(null);setEditCard(null);setSelected(card.id);setEditSession("");
      setSuccess("Card changes published · $1.00 simulated");setError("");
      return;
    }
    const editCode=createEditingCode();
    const cards=await publishSharedCard(card,editCode);
    setWall({...EMPTY_WALL,cards});setChoosing(false);
    setSuccess("Card published · $5.00 simulated");setError("");
    return editCode;
  },[editor,editSession]);
  async function verifyAndEdit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!verifyCard||!/^[0-9]{6}$/.test(editCode))return;
    setVerifying(true);setVerifyError("");
    try {
      const {data,error}=await createClient().rpc("verify_wall_card_edit_code",{p_card_number:verifyCard.id,p_edit_code:editCode});
      if(error||!data)throw new Error("The code is incorrect. Please check your code and try again.");
      const image=await readSharedImage(verifyCard.id);
      setEditSession(data);setEditCard({...verifyCard,image});setEditor("edit");setVerifyCard(null);setEditCode("");
    } catch(e) {setVerifyError(e instanceof Error?e.message:"Could not verify the code.");}
    finally {setVerifying(false);}
  }
  async function toggleSamples() {
    if(!sampleMode&&!samples.length) {
      try {setSamples(await makeSampleCards());}
      catch {setError("Sample cards could not be prepared.");setInfo(null);return;}
    }
    setSampleMode(!sampleMode);setSelected(null);setInfo(null);
  }
  function choose() {setSelected(null);setChoosing(true);camera.current?.reset();}
  return <main className={styles.page}>
    <header className={styles.header}>
      <button className={styles.brand} onClick={()=>{setSelected(null);setChoosing(false);camera.current?.reset();}} aria-label="Global Card Wall, show the whole wall"><span className={styles.wordmark}>Global Card Wall</span></button>
      <form className={styles.search} role="search" onSubmit={search} noValidate>
        <div className={styles.searchControl}>
          <button type="submit" className={styles.searchAction} aria-label="Find card"><Search size={18}/></button>
          <label className={styles.srOnly} htmlFor="card-number-search">Card number</label>
          <input ref={searchInput} id="card-number-search" type="text" inputMode="numeric" enterKeyHint="search" autoComplete="off"
            placeholder="Search card number" value={query} aria-invalid={!!searchError}
            aria-describedby={searchError?"card-search-error":undefined}
            onChange={event=>{
              const value=event.target.value;
              if(!/^[0-9]*$/.test(value)){setSearchError("Use numbers only.");return;}
              setQuery(value);setSearchError("");
            }}/>
          {query&&<button type="button" className={styles.searchAction} aria-label="Clear card number"
            onClick={()=>{setQuery("");setSearchError("");searchInput.current?.focus();}}><X size={16}/></button>}
        </div>
        {searchError&&<span className={styles.searchError} id="card-search-error" role="alert">{searchError}</span>}
        <span className={styles.srOnly} role="status">{searchStatus}</span>
      </form>
      <div className={styles.headerAction}><span className={styles.priceLabel}>$5.00 per card</span><button className={styles.primary} onClick={choose}>Buy a card</button></div>
    </header>
    <section className={styles.wallArea} aria-label="Global Card Wall">
      <WallCamera ref={camera} cards={cards} selected={selected} onSelect={id=>{setSelected(id);setChoosing(false);}}/>
      {!choosing&&selected===null&&<div className={styles.wallInfo}><p>There are only 10,000 places on this global wall. <strong>Choose yours.</strong></p><span>{(10000-cards.length).toLocaleString("en-US")} available</span></div>}
      {choosing&&selected===null&&<div className={styles.hint}>Select an available card <button className={styles.iconButton} onClick={()=>setChoosing(false)} aria-label="Dismiss"><X size={16}/></button></div>}
      {selected!==null&&!editor&&<aside className={styles.selection} aria-label="Selected card">
        <div className={styles.selectionHead}><div><div className={styles.eyebrow}>Card details</div><h2>#{selected.toLocaleString("en-US")}</h2></div>
          <button className={styles.iconButton} aria-label="Close selection" onClick={()=>setSelected(null)}><X size={18}/></button></div>
        {selectedCard?<CardDetail card={selectedCard} sample={isSample} preview={previewId===selectedCard.id} onEdit={()=>{setVerifyCard(selectedCard);setEditCode("");setVerifyError("");}}/>:<>
          <div className={styles.summary}><div><span>Price</span><strong>{dollars(CARD_PRICE_CENTS)}</strong></div></div>
          <button className={styles.primary} disabled={!loaded||!!error} onClick={()=>setEditor("purchase")}>Buy card</button>
        </>}
      </aside>}
      {error&&<div className={styles.notice} role="alert">{error}</div>}
      {success&&<div className={styles.toast} role="status"><Check size={17}/> {success}</div>}
      {sampleMode&&<div className={styles.sampleLabel}>Sample preview</div>}
    </section>
    {verifyCard&&!editor&&<dialog ref={verifyDialog} className={styles.dialog} aria-labelledby="verify-card-title" onCancel={event=>{event.preventDefault();setVerifyCard(null);setEditCode("");}}>
      <div className={styles.dialogHead}><div><div className={styles.eyebrow}>Card #{verifyCard.id.toLocaleString("en-US")}</div><h2 id="verify-card-title">Verify card ownership</h2></div>
        <button className={styles.iconButton} onClick={()=>setVerifyCard(null)} aria-label="Close"><X size={20}/></button></div>
      <form className={styles.form} onSubmit={event=>void verifyAndEdit(event)}>
        <p className={styles.muted}>Enter your six-digit editing code to continue.</p>
        <label className={styles.field}>Six-digit editing code<input autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" placeholder="Enter your code" value={editCode} onChange={event=>setEditCode(event.target.value.replace(/[^0-9]/g,"").slice(0,6))}/></label>
        {verifyError&&<p role="alert" className={styles.error}>{verifyError}</p>}
        <button className={styles.primary} type="submit" disabled={verifying||editCode.length!==6}>{verifying?"Verifying…":"Verify code"}</button>
      </form>
    </dialog>}
    <footer className={styles.footer}>
      <div className={styles.footerBrand}><span className={styles.footerMark}>Global Card Wall</span><span className={styles.tagline}>10,000 Cards. One Global Wall.</span></div>
      <nav className={styles.footerLinks} aria-label="Information">{(["About","Terms","Privacy","Contact"] as Info[]).map(item=><button key={item} onClick={()=>setInfo(item)}>{item}</button>)}</nav>
    </footer>
    {editor&&selected!==null&&<CardEditor key={editor+selected} id={selected}
      wall={editor==="edit"&&editCard?{...wall,cards:wall.cards.map(c=>c.id===editCard.id?editCard:c)}:wall} editing={editor==="edit"}
      onClose={()=>{setEditor(null);setEditCard(null);}} onSave={save}/>}
    {info&&<InfoDialog section={info} onClose={()=>setInfo(null)} onSamples={()=>void toggleSamples()} sampleMode={sampleMode}/>}
  </main>;
}
