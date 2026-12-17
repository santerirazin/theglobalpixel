"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();
  return <button className="signout-button" onClick={async () => { await createClient().auth.signOut(); localStorage.removeItem("tgp-active-session"); router.replace("/"); router.refresh(); }}>Sign out</button>;
}
