"use client";

import { useId, useState } from "react";
import { CircleHelp } from "lucide-react";

export function InfoTip({ label, children }: { label: string; children: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <span className={`info-tip ${open ? "tip-open" : ""}`} onMouseLeave={() => setOpen(false)}>
    <button type="button" aria-label={label} aria-describedby={id} aria-expanded={open} onClick={() => setOpen(v => !v)} onBlur={() => setOpen(false)} onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}><CircleHelp size={15}/></button>
    <span id={id} className="info-tip-content" role="tooltip">{children}</span>
  </span>;
}
