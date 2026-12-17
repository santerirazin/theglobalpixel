"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function exchangeCode() {
      const code = new URLSearchParams(window.location.search).get("code");
      if (!code || !isSupabaseConfigured()) { setError("This sign-in link is invalid or has expired."); return; }
      const { data, error: authError } = await createClient().auth.exchangeCodeForSession(code);
      if (!active) return;
      if (authError) setError("This sign-in link is invalid or has expired. Request a new one and try again.");
      else {
        const requestedNext = new URLSearchParams(window.location.search).get("next") ?? "/";
        const isFirstRegistration = data.session?.user.user_metadata?.tutorial_pending === true;
        const next = isFirstRegistration ? "/?tutorial=1" : requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/";
        router.replace(next);
      }
    }
    void exchangeCode();
    return () => { active = false; };
  }, [router]);

  return <main className="auth-page"><section className="auth-card"><div className="auth-card-head"><span className="auth-eyebrow">THE GLOBAL PIXEL</span><h1>{error ? "Sign-in link expired" : "Confirming your account"}</h1><p>{error || "Please wait while we securely verify your email."}</p></div>{error && <Link className="button auth-submit" href="/signin">Return to sign in</Link>}</section></main>;
}
