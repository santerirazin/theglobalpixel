"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if (!isSupabaseConfigured()) { setError("Supabase is not configured for this project."); return; }
    setBusy(true);
    try {
      const { error: updateError } = await createClient().auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage("Password updated. Taking you to your profile…");
      window.setTimeout(() => { router.replace("/profile"); router.refresh(); }, 900);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update the password.");
    } finally { setBusy(false); }
  }

  return <section className="auth-card"><div className="auth-card-head"><span className="auth-eyebrow">THE GLOBAL PIXEL</span><h1>Choose a new password</h1><p>Use at least 10 characters for your account password.</p></div><form className="auth-form" onSubmit={submit}><label>New password<input type="password" autoComplete="new-password" minLength={10} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></label>{error && <p className="auth-message auth-error" role="alert">{error}</p>}{message && <p className="auth-message auth-success" role="status">{message}</p>}<button className="button auth-submit" disabled={busy}>{busy ? "Saving…" : "Update password"}</button></form></section>;
}
