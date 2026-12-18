"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AccountNav from "@/components/navigation/AccountNav";
import ProfileForm from "@/components/profile/ProfileForm";
import SignOutButton from "@/components/auth/SignOutButton";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type Profile = { username: string; avatar_url: string | null; created_at: string };

export default function ProfilePage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const configured = isSupabaseConfigured();

  useEffect(() => {
    if (!configured) { setLoading(false); return; }
    let active = true;
    async function loadProfile() {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (!active) return;
      if (authError || !user) { router.replace("/welcome"); return; }
      setUserId(user.id);
      setEmail(user.email ?? "");
      const { data, error: profileError } = await supabase.from("profiles").select("username, avatar_url, created_at").eq("id", user.id).maybeSingle();
      if (!active) return;
      if (profileError || !data) setError("Your profile could not be loaded. Confirm that the Supabase database migration has been applied.");
      else setProfile(data);
      setLoading(false);
    }
    void loadProfile();
    return () => { active = false; };
  }, [configured, router]);

  if (!configured) return <main className="auth-page"><section className="auth-card"><div className="auth-card-head"><span className="auth-eyebrow">ACCOUNT SETUP</span><h1>Supabase is not configured</h1><p>Add the project URL and publishable key to `.env.local`, then restart the dev server.</p></div><Link className="button auth-submit" href="/signin">Go to sign in</Link></section></main>;
  if (loading) return <main className="profile-page"><p className="profile-loading">Loading profile…</p></main>;
  if (error || !profile) return <main className="auth-page"><section className="auth-card"><div className="auth-card-head"><span className="auth-eyebrow">PROFILE</span><h1>Profile unavailable</h1><p>{error || "Please sign in again."}</p></div><Link className="button auth-submit" href="/signin">Return to sign in</Link></section></main>;

  const created = new Date(profile.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  return <main className="profile-page"><header className="profile-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><AccountNav /></header><div className="profile-shell"><div className="section-label">YOUR ACCOUNT <span className="label-rule" /></div><h1>My Account</h1><p className="profile-intro">Manage your profile, public identity, and account details.</p><section className="profile-card"><div className="profile-identity"><div className="profile-avatar">{profile.avatar_url ? <Image src={profile.avatar_url} width={43} height={43} unoptimized alt="" /> : profile.username.slice(0, 1).toUpperCase()}</div><div><h2>@{profile.username}</h2><p>{email}</p></div><SignOutButton /></div><div className="profile-meta"><div><span>Member since</span><strong>{created}</strong></div><div><span>Pixel collection</span><strong><Link href="/collection">View portfolio →</Link></strong></div></div><div className="profile-edit"><div className="section-label">PUBLIC PROFILE <span className="label-rule" /></div><ProfileForm userId={userId} initialUsername={profile.username} initialAvatarUrl={profile.avatar_url} /></div></section><p className="profile-note">Demo marketplace · Test credits only</p></div></main>;
}

