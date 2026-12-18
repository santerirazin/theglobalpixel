"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import FinancialNavigation from "@/components/navigation/FinancialNavigation";
import WelcomeExperience from "@/components/home/WelcomeExperience";
import BrandMark from "@/components/ui/BrandMark";

const accountPages = ["/account-access", "/signin", "/reset-password", "/auth/callback"];

export default function PlatformExperience({ children }: { children: ReactNode }) {
  const pathname = (usePathname() ?? "/").replace(/\/$/, "") || "/";
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const db = createClient();
    let active = true;
    const { data: { subscription } } = db.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(Boolean(session));
    });
    void db.auth.getSession().then(({ data }) => { if (active) setSignedIn(Boolean(data.session)); }).catch(() => {});
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  if (accountPages.includes(pathname)) return <div className="entry-shell">
    <div className="entry-brand"><Link href="/"><BrandMark className="brand-mark"/> THE GLOBAL PIXEL</Link></div>
    <div className="public-content finance-shell">{children}</div>
  </div>;
  if (pathname === "/welcome") return <WelcomeExperience/>;
  if (!signedIn) {
    if (pathname === "/policies" || pathname.startsWith("/policies/")) return <div className="entry-shell">
      <div className="entry-brand"><Link href="/"><BrandMark className="brand-mark"/> THE GLOBAL PIXEL</Link></div>
      <div className="finance-shell">{children}</div>
    </div>;
    return <WelcomeExperience/>;
  }
  return <><FinancialNavigation signedIn/><div key={pathname} className="finance-shell page-enter">{children}</div></>;
}