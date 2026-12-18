"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import PlatformNavigation from "@/components/navigation/PlatformNavigation";
import PublicNavigation from "@/components/product-home/PublicNavigation";
import ProductHomepage from "@/components/product-home/ProductHomepage";

const accountPages = ["/account-access", "/reset-password", "/auth/callback"];
const publicRoutes = ["/", "/explore", "/marketplace", "/statistics", "/analytics", "/about", "/help", "/policies", "/contact"];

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
  if (accountPages.includes(pathname)) return <div className="public-content">{children}</div>;
  if (pathname === "/welcome" || pathname === "/signin") return <><PublicNavigation/><ProductHomepage/></>;
  if (signedIn) return <><PlatformNavigation /><div key={pathname} className="platform-content page-enter">{children}</div></>;
  const isPublic = publicRoutes.includes(pathname) || pathname.startsWith("/policies/");
  return <><PublicNavigation/>{isPublic ? <div key={pathname} className="platform-content public-platform-content page-enter">{children}</div> : <ProductHomepage/>}</>;
}
