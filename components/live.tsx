"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ChatStatus } from "@/lib/types";

type LiveState = {
  status: ChatStatus;
  source: EventSource | null;
  /** When this page last got data (ms). */
  updated: number | null;
  touch: (at: number) => void;
  /** Grows by one with each click on the refresh button. */
  round: number;
  refresh: () => void;
};
const Live = createContext<LiveState | null>(null);
export const useLive = () => useContext(Live)!;

/** One live connection for all tabs of the channel. */
export function LiveProvider({ slug, initial, children }: { slug: string; initial: ChatStatus; children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState(initial);
  const [source, setSource] = useState<EventSource | null>(null);
  const [updated, setUpdated] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const touch = useCallback((at: number) => setUpdated((old) => Math.max(old ?? 0, at)), []);
  const refresh = useCallback(() => {
    setRound((n) => n + 1);
    router.refresh();
  }, [router]);
  useEffect(() => {
    const s = new EventSource(`/api/stream/${slug}`);
    s.addEventListener("status", (e) => setStatus(JSON.parse(e.data)));
    s.addEventListener("error", () => setStatus({ connected: false, live: false, perMinute: 0, watching: 0 }));
    const t = setTimeout(() => setSource(s), 0);
    return () => {
      clearTimeout(t);
      s.close();
    };
  }, [slug]);
  // New cards come at once. This only makes sure that nothing is missing. A hidden page asks for nothing.
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && refresh(), 60_000);
    return () => clearInterval(t);
  }, [refresh]);
  return <Live.Provider value={{ status, source, updated, touch, round, refresh }}>{children}</Live.Provider>;
}
