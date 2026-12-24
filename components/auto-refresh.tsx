"use client";

import { useEffect } from "react";
import { useLive } from "@/components/live";

/** Tells the header how old the numbers are. `at` = when the server made this page. LiveProvider loads new ones each minute. */
export function AutoRefresh({ at }: { at: number }) {
  const { touch } = useLive();
  useEffect(() => touch(at), [at, touch]);
  return null;
}
