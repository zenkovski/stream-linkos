"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Loads the numbers of the page again each minute. A hidden page asks for nothing. */
export function Refresh() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), 60_000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
