"use client";

import { useEffect, type ReactNode } from "react";

const revealTargets = ".market-section,.analytics-panel,.portfolio-metrics article,.owned-pixel,.product-section,.product-metrics article,.product-steps article,.product-listings article,.product-map-art,.settings-card,.about-card,.help-faq section";
export default function MotionProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add("motion-revealed");
        observer.unobserve(entry.target);
      }
    }, { threshold: .12 });
    const observe = (root: ParentNode) => {
      if (root instanceof Element && root.matches(revealTargets)) observer.observe(root);
      root.querySelectorAll(revealTargets).forEach(el => observer.observe(el));
    };
    observe(document);
    const mutations = new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) if (node instanceof Element) observe(node);
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    const onPreference = () => {
      if (reduced.matches) { observer.disconnect(); mutations.disconnect(); }
    };
    reduced.addEventListener("change", onPreference);
    return () => { observer.disconnect(); mutations.disconnect(); reduced.removeEventListener("change", onPreference); };
  }, []);
  return children;
}
