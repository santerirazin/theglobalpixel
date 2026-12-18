"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type Mode = "signin" | "signup" | "recovery";

export default function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    setRememberMe(localStorage.getItem("tgp-remember-me") !== "false");
    if (new URLSearchParams(window.location.search).get("mode") === "signup") setMode("signup");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!configured) {
      setError("This website build is not connected to its account service. The site owner must set the Supabase URL and publishable key in GitHub Actions Variables, then redeploy.");
      return;
    }
    if (mode === "signup" && !/^[a-zA-Z0-9_]{3,24}$/.test(username)) {
      setError("Username must be 3–24 letters, numbers or underscores.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signin") { localStorage.setItem("tgp-remember-me", String(rememberMe)); localStorage.setItem("tgp-active-session", String(rememberMe)); }
      else if (mode === "signup") { localStorage.setItem("tgp-remember-me", "true"); localStorage.setItem("tgp-active-session", "true"); }
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: username.trim().toLowerCase(), tutorial_pending: true },
            emailRedirectTo: `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/auth/callback/?next=/`,
          },
        });
        if (authError) throw authError;
        if (data.session) { router.replace("/?tutorial=1"); router.refresh(); }
        else setMessage("Check your email for a confirmation link. Your profile will be created after confirmation.");
      } else if (mode === "recovery") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/auth/callback/?next=/reset-password`,
        });
        if (authError) throw authError;
        setMessage("If an account exists for that address, a password reset link is on its way.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        router.replace("/");
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "signup" ? "Create your account" : mode === "recovery" ? "Reset your password" : "Welcome back";

  return (
    <section className="auth-card">
      <div className="auth-card-head"><span className="auth-eyebrow">THE GLOBAL PIXEL</span><h1>{title}</h1><p>{mode === "signup" ? "Create an account to access the demo marketplace." : mode === "recovery" ? "We’ll send you a secure password reset link." : "Sign in to view your portfolio and trade demo assets."}</p></div>
      <form className="auth-form" onSubmit={submit}>
        {mode === "signup" && <label>Public username<input autoComplete="username" minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" required value={username} onChange={(event) => setUsername(event.target.value)} placeholder="pixelcollector" /></label>}
        <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
        {mode !== "recovery" && <label>Password<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={10} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 10 characters" /></label>}
        {mode === "signin" && <label className="remember-field"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /> Remember me</label>}
        {error && <p className="auth-message auth-error" role="alert">{error}</p>}
        {message && <p className="auth-message auth-success" role="status">{message}</p>}
        <button className="button auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "recovery" ? "Send reset link" : "Sign in"}</button>
      </form>
      <div className="auth-links">
        {mode === "signin" && <button onClick={() => { setMode("recovery"); setError(""); setMessage(""); }}>Forgot password?</button>}
        {mode === "recovery" && <button onClick={() => { setMode("signin"); setError(""); setMessage(""); }}>Return to sign in</button>}
        {mode !== "recovery" && <p>{mode === "signup" ? "Already have an account?" : "New to The Global Pixel?"} <button onClick={() => { setMode(mode === "signup" ? "signin" : "signup"); setError(""); setMessage(""); }}>{mode === "signup" ? "Sign in" : "Create account"}</button></p>}
      </div>
      <p className="auth-demo-note">Demo marketplace · Test credits only</p>
    </section>
  );
}
