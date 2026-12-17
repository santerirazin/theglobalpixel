"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, Bell, ChartNoAxesCombined, CircleHelp, Compass, Home, Info, LayoutGrid, Search, Settings2, ShoppingCart, Sun, Moon, Monitor } from "lucide-react";
import { useState, type FormEvent } from "react";
import AccountNav from "@/components/navigation/AccountNav";
import { useTheme, type ThemePreference } from "@/components/theme/ThemeProvider";

const primary = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Map", icon: Compass },
  { href: "/markets", label: "Markets", icon: Activity },
  { href: "/marketplace", label: "Marketplace", icon: ShoppingCart },
  { href: "/portfolio", label: "Portfolio", icon: LayoutGrid },
  { href: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
];
const secondary = [
  { href: "/about", label: "About", icon: Info },
  { href: "/help", label: "Help & Support", icon: CircleHelp },
];
const mobileNavigation = [primary[1], primary[2], primary[3], primary[4], primary[5]];
const themeIcon = { dark: Moon, light: Sun, system: Monitor };

export default function PlatformNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [themeOpen, setThemeOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const ThemeIcon = themeIcon[theme];
  const authRoute = ["/signin", "/reset-password", "/auth/callback"].includes(pathname);
  if (authRoute) return null;

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (/^\d{1,7}$/.test(value) && Number(value) >= 1 && Number(value) <= 1_000_000) router.push(`/explore?pixel=${value}`);
    else if (/^\d{1,3}\s*,\s*\d{1,3}$/.test(value)) {
      const [x, y] = value.split(",").map(Number);
      if (x <= 999 && y <= 999) router.push(`/explore?pixel=${y * 1000 + x + 1}`);
      else if (value) router.push(`/markets?search=${encodeURIComponent(value)}`);
    }
    else if (value) router.push(`/markets?search=${encodeURIComponent(value)}`);
  }

  function navLinks(items: typeof primary) {
    return items.map(({ href, label, icon: Icon }) => {
      const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
      return <Link href={href} key={href} className={active ? "platform-link active" : "platform-link"} aria-current={active ? "page" : undefined}><Icon size={18} strokeWidth={1.8} /><span>{label}</span></Link>;
    });
  }

  return <>
    <aside className="platform-sidebar" aria-label="Primary navigation">
      <Link className="platform-brand" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link>
      <div className="platform-nav-label">WORKSPACE</div><nav>{navLinks(primary)}</nav>
      <div className="platform-nav-label platform-secondary-label">SUPPORT</div><nav>{navLinks(secondary)}</nav>
      <div className="platform-sidebar-note"><strong>Demo marketplace</strong><span>Test credits only · no cash value</span></div>
    </aside>
    <header className="platform-topbar">
      <Link className="platform-mobile-brand" href="/" aria-label="The Global Pixel home"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>GLOBAL PIXEL</span></Link>
      <form className="platform-search" role="search" onSubmit={search}><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pixel ID or X, Y" aria-label="Search pixel ID or coordinates" /><span>Enter</span></form>
      <div className="platform-top-actions">
        <div className="theme-switch-wrap" onMouseEnter={() => { if (window.matchMedia("(hover: hover)").matches) setThemeOpen(true); }} onMouseLeave={() => { if (window.matchMedia("(hover: hover)").matches) setThemeOpen(false); }} onFocus={() => setThemeOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setThemeOpen(false); }}><button className="platform-theme-button" aria-label={`Theme: ${theme}`} aria-expanded={themeOpen} onClick={() => { if (!window.matchMedia("(hover: hover)").matches) setThemeOpen((open) => !open); }}><ThemeIcon size={18} /><span>{theme === "system" ? "System" : theme === "dark" ? "Dark" : "Light"}</span></button>{themeOpen && <div className="theme-switch-menu" role="group" aria-label="Choose theme">{(["system", "dark", "light"] as ThemePreference[]).map((choice) => { const Icon = themeIcon[choice]; return <button key={choice} onClick={() => { setTheme(choice); setThemeOpen(false); }}>{<Icon size={16} />}{choice === "system" ? "System" : choice[0].toUpperCase() + choice.slice(1)}</button>; })}</div>}</div>
        <div className="theme-switch-wrap" onMouseEnter={() => { if (window.matchMedia("(hover: hover)").matches) setNotificationsOpen(true); }} onMouseLeave={() => { if (window.matchMedia("(hover: hover)").matches) setNotificationsOpen(false); }}><button className="platform-theme-button platform-notifications-button" aria-label="Notifications" aria-expanded={notificationsOpen} onFocus={() => { if (window.matchMedia("(hover: hover)").matches) setNotificationsOpen(true); }} onBlur={(event) => { if (!event.currentTarget.parentElement?.contains(event.relatedTarget as Node | null)) setNotificationsOpen(false); }} onClick={(event) => { const hasHover = window.matchMedia("(hover: hover)").matches; if (!hasHover) setNotificationsOpen((open) => !open); else if (event.detail === 0) setNotificationsOpen(true); }}><Bell size={18} /><span>Notifications</span></button>{notificationsOpen && <div className="theme-switch-menu notification-menu" role="status"><strong>Notifications</strong><span>Email delivery is not enabled. There are no notifications to display.</span></div>}</div>
        <Link className="platform-settings-shortcut" href="/settings" aria-label="Settings"><Settings2 size={18} /><span>Settings</span></Link>
        <AccountNav />
      </div>
    </header>
    <nav className="platform-bottom-nav" aria-label="Mobile navigation">{navLinks(mobileNavigation)}</nav>
  </>;
}
