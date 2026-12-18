"use client";

import { useEffect, type ReactNode } from "react";

const targets = ".finance-section,.finance-final,.market-section,.analytics-panel,.portfolio-metrics article,.owned-pixel,.settings-card,.market-chart,.document-section,.trade-panel";
export default function MotionProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const preference=window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!("IntersectionObserver" in window)) return;
    let observer:IntersectionObserver | null=null;
    const pending=new Set<Element>();
    function clear() {
      observer?.disconnect();
      pending.forEach(el=>el.classList.remove("motion-wait"));
      pending.clear();
    }
    function start() {
      clear();
      if(preference.matches) return;
      observer=new IntersectionObserver(entries=>{
        for(const entry of entries) if(entry.isIntersecting) {
          entry.target.classList.remove("motion-wait");
          entry.target.classList.add("motion-revealed");
          pending.delete(entry.target);
          observer?.unobserve(entry.target);
        }
      },{threshold:.08});
      scan(document);
    }
    function scan(root:ParentNode) {
      if(preference.matches || !observer) return;
      const add=(el:Element)=>{
        if(el.classList.contains("motion-revealed") || pending.has(el)) return;
        if(el.getBoundingClientRect().top<window.innerHeight) return;
        el.classList.add("motion-wait"); pending.add(el); observer?.observe(el);
      };
      if(root instanceof Element && root.matches(targets)) add(root);
      root.querySelectorAll(targets).forEach(add);
    }
    start();
    const mutations=new MutationObserver(records=>{
      for(const record of records) {
        for(const node of record.addedNodes) if(node instanceof Element) scan(node);
        for(const node of record.removedNodes) if(node instanceof Element) {
          for(const el of pending) if(node===el || node.contains(el)) {observer?.unobserve(el);pending.delete(el);el.classList.remove("motion-wait");}
        }
      }
    });
    mutations.observe(document.body,{childList:true,subtree:true});
    preference.addEventListener("change",start);
    return ()=>{clear();mutations.disconnect();preference.removeEventListener("change",start);};
  },[]);
  return children;
}