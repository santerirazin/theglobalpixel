import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import SignOutButton from "@/components/auth/SignOutButton";

export default async function AccountNav() {
  if (!isSupabaseConfigured()) return <div className="header-actions"><Link className="signin" href="/signin">Sign in</Link><Link className="button button-small" href="/signin">Connect account</Link></div>;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <div className="header-actions"><Link className="signin" href="/signin">Sign in</Link><Link className="button button-small" href="/signin">Connect account</Link></div>;

  const { data: profile } = await supabase.from("profiles").select("username").eq("id", user.id).maybeSingle();
  return <div className="header-actions"><Link className="account-link" href="/profile">@{profile?.username ?? "account"}</Link><SignOutButton /></div>;
}
