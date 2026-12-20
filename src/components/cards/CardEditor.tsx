"use client";

import {useEffect, useRef, useState, type FormEvent} from "react";
import Image from "next/image";
import {ImagePlus, Plus, X} from "lucide-react";
import {CARD_PRICE_CENTS, EDIT_PRICE_CENTS} from "@/lib/cards/wall-state";
import CountryFlag from "./CountryFlag";
import type {CardLink, LocalCard, LocalWall} from "@/lib/cards/local-store";
import styles from "./wall.module.css";

const regions = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const regionNames = new Intl.DisplayNames(["en"], {type:"region"});
const countries = regions.map(code=>({code, name:regionNames.of(code) ?? code})).sort((a,b)=>a.name.localeCompare(b.name));
export const flag = (code:string) => code ? String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0))) : "";
export const dollars = (cents:number) => "$"+(cents/100).toFixed(2);
type Props = {id:number; wall:LocalWall; editing:boolean; onClose:()=>void; onSave:(card:LocalCard)=>Promise<string|void>};

async function prepareImage(file:File,progress:(value:number)=>void):Promise<{image:Blob; thumbnail:Blob}> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 12*1024*1024) throw new Error("Please choose an image smaller than 12 MB.");
  progress(20);
  const bitmap=await createImageBitmap(file);
  try {
    progress(55);
    const resize=(w:number,h:number)=>new Promise<Blob>((resolve,reject)=>{
      const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext("2d");
      if(!ctx){reject(new Error("Image processing is unavailable."));return;}
      const scale=Math.min(w/bitmap.width,h/bitmap.height);
      const drawWidth=bitmap.width*scale, drawHeight=bitmap.height*scale;
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(bitmap,(w-drawWidth)/2,(h-drawHeight)/2,drawWidth,drawHeight);
      canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not prepare image.")),"image/webp",.9);
    });
    const [image,thumbnail]=await Promise.all([resize(1120,720),resize(336,216)]);
    progress(100);
    return {image,thumbnail};
  } finally {bitmap.close();}
}

export default function CardEditor({id,wall,editing,onClose,onSave}:Props) {
  const existing=editing?wall.cards.find(card=>card.id===id):null;
  const dialog=useRef<HTMLDialogElement>(null);
  const fileInput=useRef<HTMLInputElement>(null);
  const countryMenu=useRef<HTMLDetailsElement>(null);
  const [pictures,setPictures]=useState<{image:Blob;thumbnail:Blob}|null>(existing?{image:existing.image,thumbnail:existing.thumbnail}:null);
  const [preview,setPreview]=useState("");
  const [name,setName]=useState(existing?.name ?? "");
  const [information,setInformation]=useState(existing?.information ?? "");
  const [country,setCountry]=useState(existing?.country ?? "");
  const [links,setLinks]=useState<CardLink[]>(existing?.links ?? []);
  const [confirm,setConfirm]=useState(false);
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState<number|null>(null);
  const [error,setError]=useState("");
  const [issuedCode,setIssuedCode]=useState("");
  const [copied,setCopied]=useState(false);
  const [dragging,setDragging]=useState(false);
  useEffect(()=>{
    const el=dialog.current;el?.showModal();
    return ()=>{el?.close();};
  },[]);
  useEffect(()=>{
    if(!pictures){setPreview("");return;}
    const url=URL.createObjectURL(pictures.image);setPreview(url);
    return ()=>URL.revokeObjectURL(url);
  },[pictures]);
  async function choose(file?:File) {
    if(!file)return;
    setError("");setBusy(true);setProgress(0);
    try {setPictures(await prepareImage(file,setProgress));}
    catch(e){setError(e instanceof Error?e.message:"Could not read the image.");}
    finally {setBusy(false);setProgress(null);if(fileInput.current)fileInput.current.value="";}
  }
  function review(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");
    if(!pictures){setError("A main image is required.");return;}
    if(editing&&existing&&pictures.image===existing.image&&name.trim()===existing.name&&
      information.trim()===existing.information&&country===existing.country&&JSON.stringify(links)===JSON.stringify(existing.links)) {
      setError("No changes to save.");return;
    }
    setConfirm(true);
  }
  async function save() {
    if(!pictures)return;
    setBusy(true);setError("");
    try {
      const code=await onSave({id,name:name.trim()||"Card #"+id,information:information.trim(),country,
        links:links.filter(l=>l.url.trim()).map(l=>({url:l.url.trim(),label:l.label.trim()})),
        ...pictures,credits:existing?.credits ?? CARD_PRICE_CENTS,purchasedAt:existing?.purchasedAt ?? Date.now()});
      if(code){setIssuedCode(code);setConfirm(false);}
    } catch(e){setError(e instanceof Error?e.message:"Could not save your card.");}
    finally {setBusy(false);}
  }
  return <dialog ref={dialog} className={styles.dialog} onCancel={event=>{event.preventDefault();if(!busy)onClose();}}>
    <div className={styles.dialogHead}>
      <div><div className={styles.eyebrow}>Card #{id.toLocaleString("en-US")}</div><h2>{confirm?(editing?"Confirm edit":"Confirm purchase"):editing?"Edit your card":"Customize your card"}</h2></div>
      <button className={styles.iconButton} onClick={onClose} disabled={busy} aria-label="Close"><X size={20}/></button>
    </div>
    {issuedCode?<div className={styles.form}>
      <h3>Your card has been purchased!</h3><div className={styles.summary}><div><span>Card number</span><strong>#{id.toLocaleString("en-US")}</strong></div></div>
      <label className={styles.field}>Your personal editing code<input readOnly value={issuedCode} inputMode="numeric"/></label>
      <p className={styles.muted}>Save this code securely. You will need it to edit your card in the future. Never share it with anyone if you don&apos;t want them to be able to edit your card.</p>
      <button className={styles.secondary} onClick={()=>{void navigator.clipboard.writeText(issuedCode).then(()=>setCopied(true)).catch(()=>setError("Could not copy the code."));}}>{copied?"Code copied":"Copy code"}</button>
      {error&&<p role="alert" className={styles.error}>{error}</p>}
      <button className={styles.primary} onClick={onClose}>Close</button>
    </div>:confirm?<div className={styles.form}>
      {preview&&<div className={styles.previewLarge}><Image src={preview} alt="Card preview" fill unoptimized/></div>}
      <div className={styles.summary}>
        <div><span>Card</span><strong>#{id} · {name.trim()||"Card #"+id}</strong></div>
        <div><span>{editing?"Edit fee":"Card price"}</span><strong>{dollars(editing?EDIT_PRICE_CENTS:CARD_PRICE_CENTS)}</strong></div>
      </div>
      <p className={styles.muted}>Prototype payment · no real transaction</p>
      {error&&<p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.actions}><button className={styles.secondary} onClick={()=>setConfirm(false)} disabled={busy}>Back</button>
      <button className={styles.primary} onClick={()=>void save()} disabled={busy}>{busy?"Saving…":editing?"Confirm card editing · $1.00":"Confirm purchase"}</button></div>
    </div>:<form className={styles.form} onSubmit={review}>
      <p className={styles.muted}>Your image will appear on the GLOBAL CARD WALL. Additional information will be visible when someone opens your card.</p>
      <label className={styles.fieldLabel}>Main image <span>Required</span></label>
      <p className={styles.muted}>The whole image is kept. If its shape does not match the card, empty space will remain around it.</p>
      <div className={styles.dropzone+(dragging?" "+styles.dragging:"")}
        onDragOver={event=>{event.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)}
        onDrop={event=>{event.preventDefault();setDragging(false);void choose(event.dataTransfer.files[0]);}}>
        {preview?<div className={styles.previewSmall}><Image src={preview} alt="Selected image" fill unoptimized/></div>:<ImagePlus size={25}/>}
        <div><button type="button" className={styles.textButton} onClick={()=>fileInput.current?.click()} disabled={busy}>{preview?"Replace image":"Choose an image"}</button>
        <div className={styles.muted}>or drop here · up to 12 MB</div></div>
        {pictures&&<button type="button" className={styles.iconButton} aria-label="Remove image" onClick={()=>setPictures(null)}><X size={16}/></button>}
        <input ref={fileInput} type="file" accept="image/*" hidden onChange={event=>void choose(event.target.files?.[0])}/>
      </div>
      {progress!==null&&<div className={styles.progress} role="progressbar" aria-label="Preparing image" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{width:progress+"%"}}/></div>}
      <label className={styles.field}>Card name <span>Optional</span><input value={name} maxLength={80} onChange={e=>setName(e.target.value)} placeholder={"Card #"+id}/></label>
      <div className={styles.field}>
        <div>Country <span>Optional</span></div>
        <details ref={countryMenu} className={styles.countryMenu}>
          <summary>{country?<CountryFlag key={country} code={country}/>:"Select a country"}</summary>
          <div className={styles.countryOptions}>
            <button type="button" onClick={()=>{setCountry("");if(countryMenu.current)countryMenu.current.open=false;}}>No country</button>
            {countries.map(c=><button type="button" key={c.code} aria-pressed={country===c.code} onClick={()=>{
              setCountry(c.code);if(countryMenu.current)countryMenu.current.open=false;
            }}><CountryFlag code={c.code}/></button>)}
          </div>
        </details>
      </div>
      <label className={styles.field}>Additional information <span>Optional</span><textarea rows={3} maxLength={1000} value={information} onChange={e=>setInformation(e.target.value)}/></label>
      <div className={styles.field}><div>Links <span>{links.length}/20 · Optional</span></div>
        {links.map((link,index)=><div className={styles.linkRow} key={index}>
          <input aria-label={"Link "+(index+1)+" URL"} type="url" required placeholder="https://example.com" value={link.url}
            onChange={e=>setLinks(links.map((l,i)=>i===index?{...l,url:e.target.value}:l))}/>
          <input aria-label={"Link "+(index+1)+" label"} placeholder="Label" maxLength={60} value={link.label}
            onChange={e=>setLinks(links.map((l,i)=>i===index?{...l,label:e.target.value}:l))}/>
          <button type="button" className={styles.iconButton} aria-label={"Remove link "+(index+1)} onClick={()=>setLinks(links.filter((_,i)=>i!==index))}><X size={16}/></button>
        </div>)}
        <button type="button" className={styles.secondary} disabled={links.length>=20} onClick={()=>setLinks([...links,{url:"",label:""}])}><Plus size={15}/> Add link</button>
      </div>
      <div className={styles.summary}><div><span>{editing?"Edit fee":"Card price"}</span><strong>{dollars(editing?EDIT_PRICE_CENTS:CARD_PRICE_CENTS)}</strong></div></div>
      <p className={styles.muted}>After confirmation, the updated card and country flag will be visible to everyone on the shared wall.</p>
      {error&&<p role="alert" className={styles.error}>{error}</p>}
      <button className={styles.primary} disabled={busy} type="submit">{busy?"Preparing…":editing?"Preview edit":"Review purchase"}</button>
    </form>}
  </dialog>;
}
