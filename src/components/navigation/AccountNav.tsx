"use client";

import Link from "next/link";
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

  if (!user) return <div className="header-actions"><Link className="signin" href="/signin">Sign in</Link><Link className="button button-small" href="/signin">Connect account</Link></div>;
  return <div className="header-actions"><Link className="account-link" href="/profile">@{username || "account"}</Link><SignOutButton /></div>;
}
