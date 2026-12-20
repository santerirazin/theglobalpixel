"use client";

import {useEffect} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";

export default function LegacyRoute({target, mine=false}: {target: string; mine?: boolean}) {
  const router = useRouter();
  useEffect(()=>{
    const params = new URLSearchParams(window.location.search);
    if (mine) params.set("view", "mine");
    const query = params.toString();
    router.replace(target + (query ? "?" + query : ""));
  }, [router, target, mine]);
  return <main><p>Continue to <Link href={target}>{target === "/account-access" ? "Sign in" : "GLOBAL CARD WALL"}</Link>.</p></main>;
}
