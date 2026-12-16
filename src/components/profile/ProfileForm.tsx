"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ProfileForm({ userId, initialUsername, initialAvatarUrl }: { userId: string; initialUsername: string; initialAvatarUrl: string | null }) {
  const [username, setUsername] = useState(initialUsername);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl ?? "");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setNotice(""); setError("");
    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) { setError("Username must be 3–24 letters, numbers or underscores."); return; }
    setBusy(true);
    const { error: updateError } = await createClient().from("profiles").update({ username: cleanUsername, avatar_url: avatarUrl.trim() || null }).eq("id", userId);
    setBusy(false);
    if (updateError) setError(updateError.code === "23505" ? "That username is already taken." : updateError.message);
    else { setUsername(cleanUsername); setNotice("Profile saved."); }
  }

  return <form className="profile-form" onSubmit={save}><label>Public username<input value={username} minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" required onChange={(event) => setUsername(event.target.value)} /></label><label>Profile picture URL <span className="field-optional">OPTIONAL</span><input type="url" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} placeholder="https://example.com/avatar.jpg" /></label>{error && <p className="auth-message auth-error" role="alert">{error}</p>}{notice && <p className="auth-message auth-success" role="status">{notice}</p>}<button className="button" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></form>;
}
