"use client";

import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const browserClients = new Map<string, SupabaseClient<Database>>();

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. Add the public URL and publishable key to .env.local.");
  const activePreference = localStorage.getItem("tgp-active-session");
  const remember = activePreference === "true" || (activePreference === null && localStorage.getItem("tgp-remember-me") !== "false");
  const storage = remember ? localStorage : sessionStorage;
  const clientKey = remember ? "persistent" : "session";
  let browserClient = browserClients.get(clientKey);
  if (!browserClient) {
    browserClient = createSupabaseClient<Database>(url, key, {
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage },
    });
    browserClients.set(clientKey, browserClient);
  }
  return browserClient;
}
