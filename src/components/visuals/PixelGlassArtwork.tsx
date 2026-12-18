"use client";

import { useId, useRef, type PointerEvent } from "react";

const point=(x:number,y:number,z=0)=>[48+22*x+11*y,208-5*x+13*y-z];
const points=(coords:number[][])=>coords.map(([x,y,z=0])=>point(x,y,z).join(",")).join(" ");
const highlights=new Set(["2,5","3,5","3,6","5,9","6,9","6,10","8,3","9,3","9,4","10,12","11,12","12,8","13,8","13,9","15,5","15,14","7,14","4,13"]);
const cubes=[[3,6,18,1.5],[9,4,27,2],[11,12,20,1.7],[13,9,12,1],[6,10,12,1]];
export default function PixelGlassArtwork({ className="" }: { className?:string }) {
  const id=useId().replace(/:/g,"");
  const art=useRef<HTMLDivElement>(null);
  function move(e:PointerEvent<HTMLDivElement>) {
    if(e.pointerType!=="mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !art.current) return;
    const r=e.currentTarget.getBoundingClientRect();
    art.current.style.setProperty("--art-x",((e.clientX-r.left)/r.width-.5)*8+"px");
    art.current.style.setProperty("--art-y",((e.clientY-r.top)/r.height-.5)*8+"px");
  }
  function reset() {art.current?.style.removeProperty("--art-x");art.current?.style.removeProperty("--art-y");}
  return <div className={"pixel-glass-art "+className} ref={art} onPointerMove={move} onPointerLeave={reset} aria-hidden="true">
    <svg viewBox="0 0 700 520" fill="none" className="pixel-art-svg">
      <defs>
        <linearGradient id={id+"plane"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#263447" stopOpacity=".86"/><stop offset=".48" stopColor="#101923" stopOpacity=".93"/><stop offset="1" stopColor="#26364a" stopOpacity=".85"/></linearGradient>
        <linearGradient id={id+"edge"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a4b9d1" stopOpacity=".7"/><stop offset=".45" stopColor="#53677e" stopOpacity=".6"/><stop offset="1" stopColor="#1c2938" stopOpacity=".8"/></linearGradient>
        <radialGradient id={id+"glow"}><stop stopColor="#759bd3" stopOpacity=".25"/><stop offset="1" stopColor="#759bd3" stopOpacity="0"/></radialGradient>
        <linearGradient id={id+"sheen"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d5e5fa" stopOpacity=".14"/><stop offset=".38" stopColor="#d5e5fa" stopOpacity="0"/><stop offset=".53" stopColor="#d5e5fa" stopOpacity=".07"/><stop offset=".7" stopColor="#d5e5fa" stopOpacity="0"/></linearGradient>
        <linearGradient id={id+"tile"} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e0edff" stopOpacity=".78"/><stop offset=".45" stopColor="#97b5da" stopOpacity=".46"/><stop offset="1" stopColor="#526d92" stopOpacity=".72"/></linearGradient>
        <filter id={id+"shadow"} x="-40%" y="-50%" width="180%" height="200%"><feGaussianBlur stdDeviation="17"/></filter>
      </defs>
      <ellipse cx="360" cy="320" rx="300" ry="180" fill={"url(#"+id+"glow)"}/>
      <polygon points={points([[0,0,0],[18,0,0],[18,18,0],[0,18,0]])} fill="#000" opacity=".65" transform="translate(0 26)" filter={"url(#"+id+"shadow)"}/>
      <g className="art-board">
        <polygon points={points([[0,18,0],[18,18,0],[18,18,-12],[0,18,-12]])} fill={"url(#"+id+"edge)"} stroke="#7d94ad" strokeOpacity=".42"/>
        <polygon points={points([[18,0,0],[18,18,0],[18,18,-12],[18,0,-12]])} fill="#263747" stroke="#71859d" strokeOpacity=".65"/>
        <polygon points={points([[0,0,0],[18,0,0],[18,18,0],[0,18,0]])} fill={"url(#"+id+"plane)"} stroke="#a9bdd4" strokeOpacity=".7"/>
        {Array.from({length:324},(_,i)=>{
          const x=i%18,y=Math.floor(i/18),lit=highlights.has(x+","+y);
          return <polygon key={i} points={points([[x+.08,y+.08],[x+.92,y+.08],[x+.92,y+.92],[x+.08,y+.92]])}
            fill={lit?"#a8c3e8":"#8ca5c3"} fillOpacity={lit ? .56 : .085} stroke={lit?"#c5dbf5":"#a1b7d1"} strokeOpacity={lit ? .5 : .13} strokeWidth=".45"/>;
        })}
        <polygon points={points([[0,0,0],[18,0,0],[18,18,0],[0,18,0]])} fill={"url(#"+id+"sheen)"} pointerEvents="none"/>
        <polyline points={points([[0,18,-10],[18,18,-10],[18,0,-10]])} stroke="#b4cbe3" strokeOpacity=".5" strokeWidth="1.2"/>
        {cubes.map(([x,y,z,size],i)=><g key={i} className="art-cube" style={{animationDelay:(i*-.55)+"s"}}>
          <polygon points={points([[x,y,z],[x+size,y,z],[x+size,y+size,z],[x,y+size,z]])} fill={"url(#"+id+"tile)"} stroke="#d7e8ff" strokeOpacity=".8" strokeWidth="1"/>
          <polygon points={points([[x,y+size,z],[x+size,y+size,z],[x+size,y+size,z-4],[x,y+size,z-4]])} fill="#7998be" fillOpacity=".75" stroke="#bfd5ef" strokeOpacity=".35" strokeWidth=".5"/>
          <polygon points={points([[x+size,y,z],[x+size,y+size,z],[x+size,y+size,z-4],[x+size,y,z-4]])} fill="#405976" fillOpacity=".9"/>
        </g>)}
      </g>
    </svg>
  </div>;
}