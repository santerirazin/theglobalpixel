"use client";

import {useCallback, useEffect, useRef, useState, useId, type FormEvent} from "react";
import Image from "next/image";
import {ArrowUpRight, CircleCheck, Search, X} from "lucide-react";
import {EMPTY_WALL, readWall, saveWallCard, type LocalCard, type LocalWall} from "@/lib/cards/local-store";
import {topCards} from "@/lib/cards/ranking";
import {parseCardNumber} from "@/lib/cards/geometry";
import WallCamera, {type WallControls} from "./WallCamera";
import CardEditor, {dollars, flag} from "./CardEditor";
import styles from "./wall.module.css";

function Trophy({rank}:{rank:number}) {
  const id=useId().replace(/:/g,"");
  const colors=rank===1?["#fff1ae","#d9a83b","#80521a"]:rank===2?["#ffffff","#b8c2ce","#687384"]:["#ffd0a6","#bb794b","#704126"];
  return <svg className={styles.trophy} viewBox="0 0 36 40" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" x2="1" y1="0" y2="1"><stop stopColor={colors[0]}/><stop offset=".48" stopColor={colors[1]}/><stop offset="1" stopColor={colors[2]}/></linearGradient></defs>
    <g fill={"url(#"+id+")"} stroke={colors[2]} strokeWidth=".8" strokeLinejoin="round">
      <path d="M9 8H4c0 8 3 12 10 13l1-3C9 17 7 14 7 11h3M27 8h5c0 8-3 12-10 13l-1-3c6-1 8-4 8-7h-3"/>
      <path d="M9 5h18l-2 12c-1 5-4 7-7 8-3-1-6-3-7-8z"/>
      <path d="M16 24h4v7l5 3v2H11v-2l5-3z"/>
    </g><path d="M12 7h3l-1 10" stroke="white" opacity=".55" fill="none" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>;
}

function CardDetail({card,onEdit}:{card:LocalCard;onEdit:()=>void}) {
  const [url,setUrl]=useState("");
  useEffect(()=>{
    const objectUrl=URL.createObjectURL(card.image);setUrl(objectUrl);
    return ()=>URL.revokeObjectURL(objectUrl);
  },[card.image]);
  return <div className={styles.detail}>
    {url&&<div className={styles.previewLarge}><Image src={url} alt={card.name} fill unoptimized/></div>}
    <h3>{card.name}</h3>
    {card.country&&<p className={styles.muted}>{flag(card.country)}</p>}
    {card.information&&<p className={styles.detailText}>{card.information}</p>}
    {card.links.length>0&&<div className={styles.detailLinks}>{card.links.map((link,index)=><a key={index} href={link.url} target="_blank" rel="noopener noreferrer">{link.label||link.url} <ArrowUpRight size={14}/></a>)}</div>}
    <button className={styles.secondary} onClick={onEdit}>EDIT CARD</button>
  </div>;
}

export default function GlobalCardWall() {
  const [wall,setWall]=useState<LocalWall>(EMPTY_WALL);
  const [loaded,setLoaded]=useState(false);
  const [error,setError]=useState("");
  const [selected,setSelected]=useState<number|null>(null);
  const [editor,setEditor]=useState<"purchase"|"edit"|null>(null);
  const [success,setSuccess]=useState(false);
  const [query,setQuery]=useState("");
  const [searchError,setSearchError]=useState("");
  const [searchStatus,setSearchStatus]=useState("");
  const searchInput=useRef<HTMLInputElement>(null);
  const invalidInput=useRef(false);
  const camera=useRef<WallControls>(null);
  function search(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(invalidInput.current){setSearchError("Use numbers only.");return;}
    const result=parseCardNumber(query);
    if(result.id===undefined){setSearchError(result.error);return;}
    setSearchError("");setSelected(null);setSearchStatus("Navigating to card "+result.id.toLocaleString("en-US")+".");
    if(window.matchMedia("(pointer: coarse)").matches)searchInput.current?.blur();
    camera.current?.focusCard(result.id);
  }
  useEffect(()=>{
    let active=true;
    const refresh=()=>void readWall().then(result=>{if(active){setWall(result);setLoaded(true);setError("");}})
      .catch(()=>{if(active){setLoaded(true);setError("Local storage is unavailable. Purchases cannot be saved.");}});
    refresh();window.addEventListener("focus",refresh);
    return ()=>{active=false;window.removeEventListener("focus",refresh);};
  },[]);
  useEffect(()=>{
    if(!success)return;
    const timer=window.setTimeout(()=>setSuccess(false),3500);
    return ()=>window.clearTimeout(timer);
  },[success]);
  const save=useCallback(async(card:LocalCard)=>{
    const result=await saveWallCard(card,editor==="edit");
    setWall(result);setEditor(null);setSelected(null);setSuccess(true);setError("");
  },[editor]);
  const owned=wall.card?.id===selected?wall.card:null;
  const leaders=topCards(wall.card?[wall.card]:[]);
  return <main className={styles.page}>
    <header className={styles.header}>
      <div className={styles.brand}><div className={styles.wordmark}>GLOBAL CARD WALL</div><div className={styles.tagline}>10,000 Cards. One Global Wall.</div></div>
      <form className={styles.search} role="search" onSubmit={search} noValidate>
        <div className={styles.searchControl}>
          <button type="submit" className={styles.searchAction} aria-label="Find card"><Search size={19}/></button>
          <label className={styles.srOnly} htmlFor="card-number-search">Card number</label>
          <input ref={searchInput} id="card-number-search" type="text" inputMode="numeric" enterKeyHint="search" autoComplete="off"
            placeholder="Find a card by number..." value={query} aria-invalid={!!searchError}
            aria-describedby={searchError?"card-search-error":undefined}
            onChange={event=>{
              const value=event.target.value;
              if(!/^[0-9]*$/.test(value)){invalidInput.current=true;setSearchError("Use numbers only.");return;}
              invalidInput.current=false;
              setQuery(value);setSearchError("");
            }}/>
          {query&&<button type="button" className={styles.searchAction} aria-label="Clear card number"
            onClick={()=>{invalidInput.current=false;setQuery("");setSearchError("");searchInput.current?.focus();}}><X size={17}/></button>}
        </div>
        {searchError&&<span className={styles.searchError} id="card-search-error" role="alert">{searchError}</span>}
        <span className={styles.srOnly} role="status">{searchStatus}</span>
      </form>
      <div className={styles.wallet}><span className={styles.eyebrow}>DEMO CREDITS</span><strong>{wall.balance.toLocaleString()}</strong></div>
    </header>
    <section className={styles.wallArea} aria-label="Global Card Wall">
      <WallCamera ref={camera} card={wall.card} selected={selected} onSelect={id=>setSelected(id)}/>
      {selected!==null&&!editor&&<aside className={styles.selection} aria-label="Selected card">
        <div className={styles.selectionHead}><div><div className={styles.eyebrow}>SELECTED CARD</div><h2>#{selected.toLocaleString()}</h2></div>
          <button className={styles.iconButton} aria-label="Close selection" onClick={()=>setSelected(null)}><X size={18}/></button></div>
        {owned?<CardDetail card={owned} onEdit={()=>setEditor("edit")}/>:<>
          <button className={styles.primary} disabled={!loaded||!!error||!!wall.card} onClick={()=>setEditor("purchase")}>BUY CARD</button>
          {wall.card&&<p className={styles.muted}>This browser already owns one card.</p>}
        </>}
      </aside>}
      {error&&<div className={styles.notice} role="alert">{error}</div>}
      {success&&<div className={styles.toast} role="status"><CircleCheck size={18}/> Card saved locally</div>}
    </section>
    <section className={styles.leaderboard} aria-labelledby="leaderboard-title">
      <div className={styles.boardHead}><div><div className={styles.eyebrow}>TOP 10</div><h2 id="leaderboard-title">Leaderboards</h2></div>
        <span className={styles.localNote}>Local demo · saved in this browser</span></div>
      {leaders.length?<div className={styles.entries}>
        {leaders.map((card,index)=><button key={card.id} className={styles.entry} onClick={()=>{setSelected(null);camera.current?.focusCard(card.id);}}>
          {index<3?<Trophy rank={index+1}/>:<span>{index+1}</span>}<span className={styles.entryText}><strong>{card.name}</strong><small>#{card.id.toLocaleString()}</small></span>
          <span className={styles.entryAmount}>{card.credits.toLocaleString()}<small>{dollars(card.credits)}</small></span>
        </button>)}
      </div>:<div className={styles.emptyBoard}>Purchased cards will appear here.</div>}
    </section>
    {editor&&selected!==null&&<CardEditor key={editor+selected} id={selected} wall={wall} editing={editor==="edit"}
      onClose={()=>setEditor(null)} onSave={save}/>}
  </main>;
}
