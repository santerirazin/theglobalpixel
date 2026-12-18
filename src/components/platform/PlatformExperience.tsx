"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import FinancialNavigation from "@/components/navigation/FinancialNavigation";
import ProductHomepage from "@/components/product-home/ProductHomepage";

const accountPages = ["/account-access", "/signin", "/reset-password", "/auth/callback"];
const publicRoutes = ["/", "/trade", "/explore", "/marketplace", "/statistics", "/analytics", "/activity", "/about", "/help", "/policies", "/contact"];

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
  if (accountPages.includes(pathname)) return <><FinancialNavigation signedIn={signedIn}/><div className="public-content finance-shell">{children}</div></>;
  if (pathname === "/welcome") return <><FinancialNavigation signedIn={signedIn}/><ProductHomepage/></>;
  if (signedIn) return <><FinancialNavigation signedIn/><div key={pathname} className="finance-shell page-enter">{children}</div></>;
  if (["/portfolio","/collection","/profile","/settings"].includes(pathname)) return <><FinancialNavigation signedIn={false}/><main className="finance-container finance-page"><div className="terminal-empty"><strong>Sign in to view your account</strong><span>Your portfolio and settings are available after signing in.</span><Link className="finance-primary" href="/account-access">Sign in</Link></div></main></>;
  const isPublic = publicRoutes.includes(pathname) || pathname.startsWith("/policies/");
  return <><FinancialNavigation signedIn={false}/>{isPublic ? <div key={pathname} className="finance-shell page-enter">{children}</div> : <ProductHomepage/>}</>;
}
