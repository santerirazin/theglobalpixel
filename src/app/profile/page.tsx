import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import AccountNav from "@/components/navigation/AccountNav";
import ProfileForm from "@/components/profile/ProfileForm";
import SignOutButton from "@/components/auth/SignOutButton";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Your profile — The Global Pixel" };

export default async function ProfilePage() {
  if (!isSupabaseConfigured()) return <main className="auth-page"><section className="auth-card"><div className="auth-card-head"><span className="auth-eyebrow">ACCOUNT SETUP</span><h1>Supabase is not configured</h1><p>Add the project URL and publishable key to `.env.local`, then restart the dev server.</p></div><Link className="button auth-submit" href="/signin">Go to sign in</Link></section></main>;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: profile } = await supabase.from("profiles").select("username, avatar_url, created_at").eq("id", user.id).maybeSingle();
  const username = profile?.username ?? user.email?.split("@")[0] ?? "member";
  const created = new Date(profile?.created_at ?? user.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

  return <main className="profile-page"><header className="profile-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><AccountNav /></header><div className="profile-shell"><div className="section-label">YOUR ACCOUNT <span className="label-rule" /></div><h1>Profile & settings</h1><p className="profile-intro">Manage how you appear in the marketplace.</p><section className="profile-card"><div className="profile-identity"><div className="profile-avatar">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : username.slice(0, 1).toUpperCase()}</div><div><h2>@{username}</h2><p>{user.email}</p></div><SignOutButton /></div><div className="profile-meta"><div><span>Member since</span><strong>{created}</strong></div><div><span>Pixel collection</span><strong>Not connected yet</strong></div></div><div className="profile-edit"><div className="section-label">PUBLIC PROFILE <span className="label-rule" /></div><ProfileForm userId={user.id} initialUsername={profile?.username ?? username} initialAvatarUrl={profile?.avatar_url ?? null} /></div></section><p className="profile-note">Demo marketplace · Test credits only</p></div></main>;
}
