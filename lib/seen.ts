// Cards this visitor has opened. Kept only in their browser.
import { useSyncExternalStore } from "react";

const KEY = "linkos-videno";
const EVENT = "linkos-videno";
const read = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
const subscribe = (fn: () => void) => {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn); // other tabs
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
};

export function useSeen(): Set<string> {
  return new Set(useSyncExternalStore(subscribe, read, () => "").split(","));
}

export function setSeen(id: string, seen: boolean) {
  const rest = read().split(",").filter((x) => x && x !== id);
  try {
    localStorage.setItem(KEY, (seen ? [...rest, id] : rest).slice(-2000).join(","));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
