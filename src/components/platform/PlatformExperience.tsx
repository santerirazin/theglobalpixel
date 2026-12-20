"use client";

import {usePathname} from "next/navigation";
import type {ReactNode} from "react";
import LegacyRoute from "@/components/platform/LegacyRoute";

export default function PlatformExperience({children}: {children: ReactNode}) {
  const path = (usePathname() ?? "/").replace(/\/$/, "") || "/";
  const allowed = ["/", "/account-access", "/reset-password", "/auth/callback", "/policies", "/contact"];
  if (allowed.includes(path) || path.startsWith("/policies/")) return <div className="public-content">{children}</div>;
  if (path === "/signin") return <LegacyRoute target="/account-access"/>;
  return <LegacyRoute target="/"/>;
}