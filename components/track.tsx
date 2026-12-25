"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

let visit = ""; // number of this visit, only in the memory of the open page
const send = (data: object) => navigator.sendBeacon("/api/visit", JSON.stringify(data));

/** Where the visitor came from: "?od=discord" in the address, or the domain of the page before. Never the full address. */
function source(): string {
  const q = new URLSearchParams(location.search);
  const tag = q.get("od") ?? q.get("utm_source");
  if (tag) return tag;
  try {
    const { host } = new URL(document.referrer);
    return host === location.host ? "" : host;
  } catch {
    return "";
  }
}

/** Tells the server which page is open and how long it was on the screen. Saves nothing in the browser. */
export function Track() {
  const page = usePathname();
  useEffect(() => {
    if ((navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl) return; // the visitor does not want it
    if (visit) send({ id: visit, page, view: true });
    else
      fetch("/api/visit", { method: "POST", body: JSON.stringify({ page, from: source() }) })
        .then((r) => r.json())
        .then((d) => void (visit = d.id ?? ""), () => {});
    let since = document.hidden ? 0 : Date.now();
    const report = () => {
      const seconds = since ? Math.round((Date.now() - since) / 1000) : 0;
      if (visit && seconds) send({ id: visit, page, seconds });
      if (visit || document.hidden) since = document.hidden ? 0 : Date.now();
    };
    const onVisible = () => (document.hidden ? report() : void (since = Date.now()));
    const timer = setInterval(report, 30_000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", report);
    return () => {
      report();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", report);
    };
  }, [page]);
  return null;
}
