"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import PlatformNavigation from "@/components/navigation/PlatformNavigation";
import WelcomeExperience from "@/components/welcome/WelcomeExperience";

const publicPages = ["/welcome", "/signin", "/account-access", "/reset-password", "/auth/callback"];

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
    void db.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(Boolean(data.session));
    }).catch(() => {});
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  if (publicPages.includes(pathname)) return <div className="public-content">{children}</div>;
  if (!signedIn) return <WelcomeExperience />;

  return <><PlatformNavigation /><div className="platform-content">{children}</div></>;
}
