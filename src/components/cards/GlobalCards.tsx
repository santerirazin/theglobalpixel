"use client";

import {useEffect, useMemo, useRef, useState} from "react";
import Link from "next/link";
import Image from "next/image";
import {ArrowRight, X} from "lucide-react";
import {CARD_COUNT, cardIdsForRows, MINIMUM_CARD_PRICE_CENTS, parseCardAmount, rankPayments, type PaymentRecord, type PublicCard} from "@/lib/cards/wall";
import styles from "./global-cards.module.css";

type DialogView = {type: "access"} | {type: "detail" | "purchase"; id: number} | null;
const currency = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD"});
const GAP = 7;

function CardMark() {
  return <svg className={styles.cardMark} viewBox="0 0 32 24" fill="none" aria-hidden="true">
    <rect x="1" y="1" width="13" height="9" rx="1.5"/><rect x="18" y="1" width="13" height="9" rx="1.5"/>
    <rect x="1" y="14" width="13" height="9" rx="1.5"/><rect x="18" y="14" width="13" height="9" rx="1.5"/>
  </svg>;
}

export default function GlobalCards({cards, payments}: {cards?: PublicCard[]; payments?: PaymentRecord[]}) {
  const wall = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [size, setSize] = useState({width: 800, height: 600});
  const [scrollTop, setScrollTop] = useState(0);
  const [view, setView] = useState<DialogView>(null);
  const [amount, setAmount] = useState("1.99");
  const [buyMode, setBuyMode] = useState(false);
  const cardData = useMemo(()=>new Map((cards ?? []).map(card=>[card.id, card])), [cards]);
  const ranking = useMemo(()=>rankPayments(payments ?? []), [payments]);

  useEffect(()=>{
    const element = wall.current;
    if (!element) return;
    const update = () => setSize({width: element.clientWidth, height: element.clientHeight});
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(()=>{
    if (view && !dialog.current?.open) dialog.current?.showModal();
  }, [view]);

  const columns = Math.max(2, Math.floor((size.width + GAP) / (size.width < 600 ? 90 : 115)));
  const cardWidth = Math.max(1, (size.width - GAP * (columns - 1)) / columns);
  const cardHeight = cardWidth * 0.66;
  const rowStep = cardHeight + GAP;
  const rows = Math.ceil(CARD_COUNT / columns);
  const first = Math.max(0, Math.floor(scrollTop / rowStep) - 3);
  const last = Math.min(rows - 1, Math.ceil((scrollTop + size.height) / rowStep) + 3);
  const ids = cardIdsForRows(first, last, columns);
  const cents = parseCardAmount(amount);
  const currentCard = view && view.type !== "access" ? cardData.get(view.id) : undefined;

  function close() {
    dialog.current?.close();
    setView(null);
  }
  function openCard(id: number) {
    setAmount("1.99");
    const status = cardData.get(id)?.status;
    setView({type: buyMode && (!status || status === "available") ? "purchase" : "detail", id});
  }
  function startBuy() {
    setBuyMode(true);
    setView({type: "access"});
  }
  function chooseCard() {
    close();
    wall.current?.focus();
  }

  return <main className={styles.page}>
    <div className={styles.layout}>
      <section className={styles.main} aria-label="Digital card wall">
        <header className={styles.header}>
          <div className={styles.identity}><CardMark/><h1>The Global Cards</h1></div>
          <button className={styles.buy} onClick={startBuy}>Buy Card <ArrowRight size={17}/></button>
        </header>
        {buyMode && !view && <div className={styles.selectionBar}>
          <span>{cards ? "Select an available card" : "Select a card to preview"}</span><button onClick={()=>setBuyMode(false)}>Cancel</button>
        </div>}
        <div ref={wall} className={styles.wall} role="region" aria-label="10,000 digital cards" tabIndex={0}
          onScroll={event=>setScrollTop(event.currentTarget.scrollTop)}>
          <div className={styles.spacer} style={{height: Math.max(0, rows * rowStep - GAP)}}>
            <div className={styles.grid} style={{top: first * rowStep, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridAutoRows: cardHeight, gap: GAP}}>
              {ids.map(id=>{
                const card = cardData.get(id);
                return <button key={id} type="button" className={styles.tile} aria-label={`Open card ${id}`} onClick={()=>openCard(id)}>
                  {card?.status === "owned" && card.thumbnailUrl ? <Image src={card.thumbnailUrl} alt="" width={230} height={152} unoptimized className={styles.artwork}/> : <CardMark/>}
                </button>;
              })}
            </div>
          </div>
        </div>
      </section>
      <aside className={styles.leaderboard} aria-label="Leaderboard">
        <h2>Leaderboard</h2>
        {ranking.length ? <ol className={styles.ranking}>{ranking.map((entry,index)=><li key={entry.accountId}>
          <span className={index < 3 ? styles.topRank : styles.rank}>{index+1}</span>
          <span>{entry.displayName}</span><strong>{currency.format(entry.totalCents / 100)}</strong>
        </li>)}</ol> : <p>{payments ? "No confirmed purchases yet." : "Ranking is unavailable until payments are connected."}</p>}
      </aside>
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="card-dialog-title"
      onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
      {view && <div className={styles.dialogBody}>
        <button className={styles.close} aria-label="Close dialog" onClick={close}><X size={20}/></button>
        {view.type === "access" ? <>
          <h2 id="card-dialog-title">Buy a card</h2>
          <p>Sign in or create an account to purchase a card.</p>
          <div className={styles.dialogActions}>
            <Link className={styles.buy} href="/account-access/" onClick={close}>Sign in</Link>
            <Link className={styles.secondary} href="/account-access/?mode=signup" onClick={close}>Create account</Link>
          </div>
          <button className={styles.textButton} onClick={chooseCard}>Browse cards</button>
        </> : <>
          <div className={styles.preview}>{currentCard?.status === "owned" && currentCard.imageUrl ? <Image src={currentCard.imageUrl} alt={currentCard.title || `Card ${view.id}`} width={640} height={400} unoptimized className={styles.artwork}/> : <CardMark/>}</div>
          <h2 id="card-dialog-title">{currentCard?.title || `Card #${view.id}`}</h2>
          <p>{currentCard ? currentCard.status === "available" ? "Available card" : currentCard.status === "pending" ? "Content awaiting review" : currentCard.ownerName || "Owned card" : "Availability not connected"}</p>
          {currentCard?.description && <p>{currentCard.description}</p>}
          {currentCard?.additionalInfo && <p>{currentCard.additionalInfo}</p>}
          {currentCard?.website && <a href={currentCard.website} target="_blank" rel="noopener noreferrer">Visit website <ArrowRight size={15}/></a>}
          {view.type === "purchase" ? <>
            <label className={styles.amount}>Purchase amount (USD)
              <input inputMode="decimal" value={amount} onChange={event=>setAmount(event.target.value)} aria-invalid={cents===null}/>
            </label>
            <p>Minimum {currency.format(MINIMUM_CARD_PRICE_CENTS / 100)}</p>
            {cents === null && <p role="alert">Enter at least $1.99, with up to two decimal places.</p>}
            <p role="status">Checkout is not connected. No payment can be made yet.</p>
          </> : (!currentCard || currentCard.status === "available") && <button className={styles.buy} onClick={()=>{setBuyMode(true);setAmount("1.99");setView({type:"purchase",id:view.id});}}>{currentCard ? "Select card" : "Preview purchase"} <ArrowRight size={17}/></button>}
        </>}
      </div>}
    </dialog>
  </main>;
}
