"use client";

import Link from "next/link";
import { ChevronDown, CircleUserRound } from "lucide-react";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";
import SignOutButton from "@/components/auth/SignOutButton";

export default function AccountNav() {
  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    let active = true;
    async function loadUsername(userId: string) {
      const { data } = await supabase.from("profiles").select("username").eq("id", userId).maybeSingle();
      if (active) setUsername(data?.username ?? "account");
    }
    void supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user);
      if (data.user) void loadUsername(data.user.id);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      if (session?.user) void loadUsername(session.user.id);
      else setUsername("");
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, [configured]);

  if (!user) return <div className="header-actions"><Link className="signin" href="/account-access">Sign in</Link></div>;
  return <details className="account-menu" onMouseEnter={(event) => { if (window.matchMedia("(hover: hover)").matches) event.currentTarget.open = true; }} onMouseLeave={(event) => { if (window.matchMedia("(hover: hover)").matches) event.currentTarget.open = false; }}><summary onClick={(event) => { if (window.matchMedia("(hover: hover)").matches && event.detail > 0) event.preventDefault(); }}><CircleUserRound size={17} /><span>@{username || "account"}</span><ChevronDown size={13} /></summary><div className="account-menu-panel"><Link href="/profile">My Account</Link><Link href="/portfolio">Portfolio</Link><Link href="/portfolio#transactions">Transaction history</Link><Link href="/settings">Settings</Link><Link href="/settings#security">Security</Link><Link href="/policies">Policies</Link><Link href="/help?tutorial=1">Tutorial & Help</Link><SignOutButton /></div></details>;
}
