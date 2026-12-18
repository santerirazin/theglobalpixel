"use client";

import Link from "next/link";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";

export default function PublicNavigation() {
  const { theme, setTheme } = useTheme();
  return <header className="public-nav">
    <div className="public-nav-inner">
      <Link href="/" className="product-wordmark"><span className="product-mark"><i/><i/><i/><i/></span> THE GLOBAL PIXEL</Link>
      <nav aria-label="Public navigation"><Link href="/explore">Map</Link><Link href="/marketplace">Marketplace</Link><Link href="/statistics">Statistics</Link></nav>
      <div className="public-nav-actions"><button className="public-theme" aria-label="Toggle color theme" onClick={() => setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light")}>{theme === "system" ? <Monitor size={18}/> : theme === "light" ? <Moon size={18}/> : <Sun size={18}/>}</button>
        <Link className="public-signin" href="/account-access">Sign in</Link><Link className="product-primary public-start" href="/account-access?mode=signup">Get started</Link></div>
    </div>
  </header>;
}
