"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import AccountNav from "@/components/navigation/AccountNav";
import ProfileForm from "@/components/profile/ProfileForm";
import { useTheme, type ThemePreference } from "@/components/theme/ThemeProvider";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function SettingsDashboard() { return <SettingsContent />; }

function SettingsContent() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [userId, setUserId] = useState("");
  const [username, setUsername] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [remember, setRemember] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setRemember(localStorage.getItem("tgp-remember-me") !== "false");
    if (!isSupabaseConfigured()) return;
    let active = true;
    async function load() {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      if (authError || !user) { router.replace("/welcome"); return; }
      setUserId(user.id); setEmail(user.email ?? "");
      const [profileResult, settingsResult] = await Promise.all([
        supabase.from("profiles").select("username, avatar_url").eq("id", user.id).maybeSingle(),
        supabase.from("user_settings").select("theme, notifications_enabled").eq("user_id", user.id).maybeSingle(),
      ]);
      if (!active) return;
      if (profileResult.error || settingsResult.error) setError("Some account settings could not be loaded. Run the latest Supabase migration.");
      setUsername(profileResult.data?.username ?? "");
      setAvatarUrl(profileResult.data?.avatar_url ?? null);
      if (settingsResult.data) { setTheme(settingsResult.data.theme); setNotifications(settingsResult.data.notifications_enabled); }
    }
    void load(); return () => { active = false; };
  }, [router, setTheme]);

  function rememberChanged(value: boolean) {
    setRemember(value); localStorage.setItem("tgp-remember-me", String(value));
  }

  async function savePreferences() {
    setBusy(true); setNotice(""); setError("");
    const { error: saveError } = await createClient().from("user_settings").upsert({ user_id: userId, theme, notifications_enabled: notifications }, { onConflict: "user_id" });
    setBusy(false);
    if (saveError) setError(saveError.message); else { localStorage.setItem("tgp-remember-me", String(remember)); setNotice("Preferences saved. The remember-me choice takes effect at your next sign-in."); }
  }

  async function updateEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(""); setError("");
    const { error: updateError } = await createClient().auth.updateUser({ email: newEmail.trim() }, { emailRedirectTo: `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/auth/callback/?next=/settings` });
    setBusy(false);
    if (updateError) setError(updateError.message); else { setNotice("Check your inbox to verify the new address. Your current email remains active until confirmation."); setNewEmail(""); }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(""); setError("");
    const { error: updateError } = await createClient().auth.updateUser({ password: newPassword });
    setBusy(false);
    if (updateError) setError(updateError.message); else { setNotice("Password updated."); setNewPassword(""); }
  }

  async function signOutEverywhere() {
    setBusy(true); const { error: signOutError } = await createClient().auth.signOut({ scope: "global" }); setBusy(false);
    if (signOutError) setError(signOutError.message); else { localStorage.removeItem("tgp-active-session"); router.replace("/"); }
  }

  async function deleteAccount() {
    if (deletePhrase !== "DELETE") return;
    setBusy(true); setError("");
    const { error: deleteError } = await createClient().rpc("delete_current_account");
    if (deleteError) { setBusy(false); setError(deleteError.message); return; }
    await createClient().auth.signOut({ scope: "local" });
    router.replace("/"); router.refresh();
  }

  if (!isSupabaseConfigured()) return <main className="auth-page"><section className="auth-card"><h1>Connect account settings</h1><p>Add Supabase configuration to use account controls.</p><Link className="button" href="/">Return home</Link></section></main>;
  return <main className="settings-page"><header className="profile-header marketplace-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><nav className="market-nav"><Link href="/collection">My Pixels</Link><AccountNav /></nav></header><div className="settings-shell"><div className="section-label">ACCOUNT <span className="label-rule" /></div><h1>Settings</h1><p className="profile-intro">Manage your profile, sign-in, and display preferences.</p>{error && <p className="market-notice error" role="alert">{error}</p>}{notice && <p className="market-notice success" role="status">{notice}</p>}
    {userId && <><section className="settings-card"><div><span className="market-overline">PUBLIC PROFILE</span><h2>Profile information</h2><p>Only your public username and avatar URL appear in the marketplace.</p></div><ProfileForm userId={userId} initialUsername={username || "pixel_user"} initialAvatarUrl={avatarUrl} /></section>
      <section className="settings-card"><div><span className="market-overline">EMAIL ADDRESS</span><h2>Change email</h2><p>Current address: {email}. The new address must be verified before it replaces this one.</p></div><form className="settings-form" onSubmit={updateEmail}><label>New email<input type="email" autoComplete="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} required /></label><button className="button" disabled={busy}>Send verification</button></form></section>
      <section className="settings-card" id="security"><div><span className="market-overline">SECURITY</span><h2>Password & sessions</h2><p>Passwords are handled by Supabase Auth and never stored by this site.</p></div><form className="settings-form" onSubmit={updatePassword}><label>New password<input type="password" autoComplete="new-password" minLength={10} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required /></label><button className="button" disabled={busy}>Change password</button></form><button className="button settings-secondary" disabled={busy} onClick={signOutEverywhere}>Sign out of all devices</button></section>
      <section className="settings-card"><div><span className="market-overline">PREFERENCES</span><h2>Appearance & notifications</h2><p>Display preference follows your device until you choose a theme.</p></div><div className="settings-form"><label>Theme<select value={theme} onChange={(event) => setTheme(event.target.value as ThemePreference)}><option value="system">Use device setting</option><option value="dark">Dark</option><option value="light">Light</option></select></label><label className="remember-field"><input type="checkbox" checked={remember} onChange={(event) => rememberChanged(event.target.checked)} /> Remember me on this device</label><label className="remember-field"><input type="checkbox" checked={notifications} onChange={(event) => setNotifications(event.target.checked)} /> Email activity updates <span className="field-optional">PREFERENCE SAVED; SENDING NOT ENABLED</span></label><button className="button" disabled={busy} onClick={savePreferences}>Save preferences</button></div><Link className="settings-helper" href="/help?tutorial=1">Open the product tutorial</Link></section>
      <section className="settings-card settings-danger"><div><span className="market-overline">ACCOUNT DELETION</span><h2>Delete your account</h2><p>Your profile and wallet are removed. Pixel ownership is released. Pseudonymous transaction and ownership records remain so the market history stays accurate.</p></div><button className="danger-button" onClick={() => { setConfirmDelete(true); setDeletePhrase(""); }}>Review deletion</button></section></>}
    <footer className="market-disclaimer"><Link href="/policies">Policies</Link> · <Link href="/policies/privacy-policy">Privacy</Link> · <Link href="/policies/risk-disclosure">Risk disclosure</Link></footer></div>
    {confirmDelete && <div className="tutorial-backdrop"><section className="delete-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-title"><h2 id="delete-title">Delete account permanently?</h2><p>This removes your sign-in, profile, wallet and current pixel ownership. Completed transaction records remain pseudonymized. This action cannot be undone.</p><label>Type DELETE to confirm<input value={deletePhrase} onChange={(event) => setDeletePhrase(event.target.value)} autoComplete="off" /></label><div><button className="tutorial-secondary" onClick={() => setConfirmDelete(false)}>Cancel</button><button className="danger-button" disabled={deletePhrase !== "DELETE" || busy} onClick={deleteAccount}>Delete account</button></div></section></div>}
  </main>;
}

