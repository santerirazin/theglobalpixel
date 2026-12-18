"use client";

import Link from "next/link";
import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

export default function TiltListing({ href, children }: { href: string; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const frame = useRef<number | null>(null);
  const next = useRef({ x: 0, y: 0 });
  function apply() {
    frame.current = null;
    ref.current?.style.setProperty("--listing-tilt-x", `${next.current.x}deg`);
    ref.current?.style.setProperty("--listing-tilt-y", `${next.current.y}deg`);
  }
  function move(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType === "touch" || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const r = event.currentTarget.getBoundingClientRect();
    next.current = { x: -((event.clientY-r.top)/r.height-.5)*4, y: ((event.clientX-r.left)/r.width-.5)*4 };
    if (frame.current == null) frame.current = requestAnimationFrame(apply);
  }
  function leave() {
    next.current = { x: 0, y: 0 };
    if (frame.current == null) frame.current = requestAnimationFrame(apply);
  }
  useEffect(() => () => { if (frame.current != null) cancelAnimationFrame(frame.current); }, []);
  return <Link ref={ref} href={href} className="listing-ad-card" onPointerMove={move} onPointerLeave={leave}>{children}</Link>;
}
