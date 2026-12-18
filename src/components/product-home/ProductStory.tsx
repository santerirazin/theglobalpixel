"use client";

import { useEffect, useRef, useState } from "react";
import DeviceMockup, { type DeviceData, type DeviceScreen } from "@/components/visuals/DeviceMockup";

const steps: { screen: DeviceScreen; title: string; text: string }[] = [
  {screen:"map", title:"Explore the global map", text:"Move through one million permanent coordinates and find available pixels."},
  {screen:"selection", title:"Inspect a pixel", text:"Select a coordinate to see its details, ownership and current availability."},
  {screen:"color", title:"Customize your pixel", text:"Choose a color for a pixel you own and save it to your collection."},
  {screen:"market", title:"Browse the marketplace", text:"Review active asking prices and list individual pixels for resale."},
  {screen:"history", title:"Follow completed sales", text:"Compare recorded sale prices over time using the market charts."},
  {screen:"collection", title:"Review your collection", text:"Keep track of your owned pixels and transaction history."},
];

export default function ProductStory({ data }: { data: DeviceData }) {
  const section=useRef<HTMLElement>(null);
  const [active,setActive]=useState(0);
  const activeRef=useRef(0);
  useEffect(() => {
    const el=section.current;
    if (!el) return;
    let frame=0, visible=false;
    const update=() => {
      frame=0;
      if (!visible) return;
      const rect=el.getBoundingClientRect();
      const items=Array.from(el.querySelectorAll<HTMLElement>(".story-step"));
      const target=window.innerWidth<700 ? window.innerHeight*.68 : window.innerHeight*.48;
      let nearest=0;
      items.forEach((item,i) => {
        const r=item.getBoundingClientRect(), best=items[nearest].getBoundingClientRect();
        if (Math.abs(r.top+r.height/2-target)<Math.abs(best.top+best.height/2-target)) nearest=i;
      });
      if (nearest!==activeRef.current) {activeRef.current=nearest;setActive(nearest);}
      const progress=Math.max(0,Math.min(1,(target-rect.top)/Math.max(1,rect.height)));
      el.style.setProperty("--story-progress",String(progress));
    };
    const onScroll=() => {if (!frame) frame=requestAnimationFrame(update);};
    const observer=new IntersectionObserver(([entry]) => {visible=entry.isIntersecting;if(visible) onScroll();});
    observer.observe(el);
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",onScroll);
    return () => {observer.disconnect();window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",onScroll);if(frame) cancelAnimationFrame(frame);};
  }, []);
  function goTo(index: number) {
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.current?.querySelectorAll(".story-step")[index]?.scrollIntoView({behavior:reduced?"instant":"smooth",block:"center"});
  }
  return <section className="product-story" ref={section} aria-label="Explore the mobile experience">
    <div className="story-copy">
      <span className="product-eyebrow">MOBILE EXPERIENCE</span><h2>Explore on your phone.</h2>
      <div className="story-steps">{steps.map((step,i) => <article key={step.screen} className={`story-step ${active===i?"story-active":""}`}>
        <button type="button" onClick={() => goTo(i)} aria-current={active===i?"step":undefined}><span>{String(i+1).padStart(2,"0")}</span><strong>{step.title}</strong></button>
        <p>{step.text}</p>
      </article>)}</div>
    </div>
    <div className="story-visual"><div className="story-visual-inner">
      <div className="story-device-glow"/>
      <DeviceMockup screen={steps[active].screen} data={data}/>
      <div className="story-progress" aria-label="Feature preview steps">{steps.map((s,i) => <button key={s.screen} aria-label={s.title} aria-current={active===i?"step":undefined} onClick={() => goTo(i)}/>)}</div>
      <span className="story-device-caption">Illustrated iPhone preview</span>
    </div></div>
  </section>;
}
