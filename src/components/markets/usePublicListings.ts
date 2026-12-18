"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type PublicListing = { id: string; pixel_id: number; x: number; y: number; color: string; username: string; price_cents: number; created_at: string };
export function usePublicListings() {
  const [listings, setListings] = useState<PublicListing[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  useEffect(() => {
    let active = true;
    async function load() {
      if (!isSupabaseConfigured()) { setStatus("unavailable"); return; }
      try {
        const { data, error } = await createClient().from("marketplace_listings")
          .select("id,pixel_id,x,y,color,username,price_cents,created_at")
          .order("created_at", { ascending: false }).limit(100);
        if (error) throw error;
        if (active) { setListings(data ?? []); setStatus("ready"); }
      } catch { if (active) setStatus("unavailable"); }
    }
    void load();
    return () => { active = false; };
  }, []);
  return { listings, status };
}