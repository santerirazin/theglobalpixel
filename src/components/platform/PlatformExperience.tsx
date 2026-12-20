"use client";

import {usePathname} from "next/navigation";
import type {ReactNode} from "react";
import LegacyRoute from "@/components/platform/LegacyRoute";

export default function PlatformExperience({children}: {children: ReactNode}) {
  const path = (usePathname() ?? "/").replace(/^\/theglobalpixel(?=\/|$)/, "").replace(/\/$/, "") || "/";
  if (path === "/" || path === "/about" || path === "/help") return children;
  return <LegacyRoute target="/"/>;
}
