"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { ChartNoAxesCombined, Crosshair, Layers3, Palette, ShoppingCart } from "lucide-react";
import { PixelArtwork } from "@/components/product-home/PixelArtwork";
import { monotonePath } from "@/components/charts/curve";

export type DeviceScreen = "map" | "selection" | "color" | "market" | "history" | "collection";
export type DeviceData = { prices: number[]; listings: { pixel_id: number; price_cents: number; color: string }[]; owned: number | null };
const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n/100);
const spring = { stiffness: 190, damping: 23, maxTilt: 5 };

function ScreenChart({ prices }: { prices: number[] }) {
  if (!prices.length) return <div className="phone-empty">No completed sales yet</div>;
  const lo=Math.min(...prices), hi=Math.max(...prices);
  const pts=prices.map((p,i) => ({x: 4+i*92/Math.max(1,prices.length-1), y: 58-(p-lo)/Math.max(1,hi-lo)*44}));
  const d=pts.length===1 ? `M 4 ${pts[0].y} L 96 ${pts[0].y}` : monotonePath(pts);
  return <svg viewBox="0 0 100 68" className="phone-chart" aria-label="Recorded sale history" role="img">
    {[15,32,49].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#34465c" strokeWidth=".7"/>)}
    <path d={d} fill="none" stroke="#65a9f5" strokeWidth="2"/>
  </svg>;
}

function DeviceContent({ screen, data }: { screen: DeviceScreen; data: DeviceData }) {
  const title = { map: "Global map", selection: "Pixel details", color: "Edit color", market: "Marketplace", history: "Price history", collection: "Collection" }[screen];
  return <div className="iphone-content" key={screen}>
    <div className="iphone-app-brand"><i/> GLOBAL PIXEL</div><strong className="iphone-title">{title}</strong>
    {screen === "map" && <><div className="iphone-map"><PixelArtwork compact/></div><div className="iphone-row"><Crosshair/> Select a pixel</div></>}
    {screen === "selection" && <><div className="iphone-map"><PixelArtwork compact/></div><div className="iphone-row"><Crosshair/> Coordinates</div><div className="iphone-row">Pixel details</div><div className="iphone-pill">Select pixel</div></>}
    {screen === "color" && <><div className="iphone-color-preview"/><div className="iphone-palette">{["#65a9f5","#79c5ae","#b89cde","#e2a5bb","#e3c36f","#495d78"].map(c => <i key={c} style={{background:c}}/>)}</div><div className="iphone-row"><Palette/> Color editor</div><div className="iphone-pill">Save color</div></>}
    {screen === "market" && (data.listings.length ? data.listings.slice(0,3).map(l => <div className="iphone-listing" key={l.pixel_id}><i style={{background:l.color}}/><span>#{String(l.pixel_id).padStart(6,"0")}<small>{money(l.price_cents)}</small></span></div>) : <div className="phone-empty"><ShoppingCart/> No active listings</div>)}
    {screen === "history" && <><div className="iphone-price">{data.prices.length ? money(data.prices[data.prices.length-1]) : "—"}</div><ScreenChart prices={data.prices}/><div className="iphone-row"><ChartNoAxesCombined/> Executed sales</div></>}
    {screen === "collection" && <><div className="iphone-row"><Layers3/> {data.owned == null ? "Your holdings" : `${data.owned} pixels`}</div><div className="iphone-palette">{["#65a9f5","#79c5ae","#b89cde","#e2a5bb","#e3c36f","#495d78"].map(c => <i key={c} style={{background:c}}/>)}</div></>}
    <div className="iphone-tabbar"><span><Crosshair/></span><span><ShoppingCart/></span><span><Layers3/></span></div>
  </div>;
}

export default function DeviceMockup({ screen, data, className = "" }: { screen: DeviceScreen; data: DeviceData; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const animation = useRef<number | null>(null);
  const state = useRef({ x:0, y:0, vx:0, vy:0, tx:0, ty:0, last:0 });
  function animate() {
    const s=state.current, now=performance.now(), dt=Math.min(.032, s.last ? (now-s.last)/1000 : .016);
    s.last=now;
    s.vx+=((s.tx-s.x)*spring.stiffness-s.vx*spring.damping)*dt;
    s.vy+=((s.ty-s.y)*spring.stiffness-s.vy*spring.damping)*dt;
    s.x+=s.vx*dt; s.y+=s.vy*dt;
    if (ref.current) {
      ref.current.style.setProperty("--tilt-x",`${s.x}deg`);
      ref.current.style.setProperty("--tilt-y",`${s.y}deg`);
      ref.current.style.setProperty("--edge-light",`${50+s.y*5}%`);
    }
    if (Math.abs(s.tx-s.x)+Math.abs(s.ty-s.y)+Math.abs(s.vx)+Math.abs(s.vy)>.025) animation.current=requestAnimationFrame(animate);
    else { animation.current=null; s.last=0; }
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch" || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const r=e.currentTarget.getBoundingClientRect();
    state.current.tx=-((e.clientY-r.top)/r.height-.5)*spring.maxTilt*2;
    state.current.ty=((e.clientX-r.left)/r.width-.5)*spring.maxTilt*2;
    if (animation.current == null) animation.current=requestAnimationFrame(animate);
  }
  function leave() {
    state.current.tx=0; state.current.ty=0;
    if (animation.current == null && (state.current.x || state.current.y)) animation.current=requestAnimationFrame(animate);
  }
  useEffect(() => () => { if (animation.current != null) cancelAnimationFrame(animation.current); }, []);
  return <div ref={ref} className={`iphone-motion ${className}`} onPointerMove={move} onPointerLeave={leave} aria-label={`Illustrated iPhone preview, ${screen}`}>
    <div className="iphone-body"><span className="iphone-button-side"/><span className="iphone-button-power"/>
      <div className="iphone-screen"><div className="iphone-island"/><div className="iphone-status"><span>9:41</span><span>▮▮▮ ▰</span></div>
        <DeviceContent screen={screen} data={data}/><div className="iphone-home-indicator"/></div>
    </div>
  </div>;
}
