"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type ThemePreference = "system" | "dark" | "light";
type ThemeContextValue = { theme: ThemePreference; setTheme: (theme: ThemePreference) => void };
const ThemeContext = createContext<ThemeContextValue>({ theme: "system", setTheme: () => undefined });
const storageKey = "tgp-theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const setTheme = useCallback((nextTheme: ThemePreference) => {
    setThemeState(nextTheme);
    localStorage.setItem(storageKey, nextTheme);
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      void supabase.auth.getUser().then(async ({ data }) => {
        if (data.user) await supabase.from("user_settings").upsert({ user_id: data.user.id, theme: nextTheme }, { onConflict: "user_id" });
      });
    }
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (stored === "dark" || stored === "light" || stored === "system") setThemeState(stored);
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    let active = true;
    async function loadAccountTheme(userId: string) {
      const { data } = await supabase.from("user_settings").select("theme").eq("user_id", userId).maybeSingle();
      if (active && data?.theme && ["system", "dark", "light"].includes(data.theme)) setThemeState(data.theme as ThemePreference);
    }
    void supabase.auth.getUser().then(({ data }) => { if (data.user) void loadAccountTheme(data.user.id); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) setTimeout(() => { void loadAccountTheme(session.user.id); }, 0);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const applyTheme = () => {
      const active = theme === "system" ? (media.matches ? "light" : "dark") : theme;
      document.documentElement.dataset.theme = active;
      document.documentElement.style.colorScheme = active;
    };
    applyTheme();
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme]);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() { return useContext(ThemeContext); }
