"use client";

import { useEffect, useRef, type PointerEvent } from "react";

/** Moves the glass drop under the button with the mouse on it, or back under the chosen one (aria-current). */
export function useFlow(path: string) {
  const list = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const flow = (to?: HTMLElement | null) => {
    const el = to ?? list.current?.querySelector<HTMLElement>("a[aria-current]");
    const d = drop.current;
    if (!d) return;
    if (!el?.offsetWidth) return void (d.style.opacity = "0");
    d.style.cssText = `opacity:1;width:${el.offsetWidth}px;translate:${el.offsetLeft}px 0`;
  };
  useEffect(() => {
    flow();
    const size = new ResizeObserver(() => flow());
    size.observe(list.current!);
    return () => size.disconnect();
  }, [path]);
  return { list, drop, flow, follow: (e: PointerEvent<HTMLElement>) => e.pointerType === "mouse" && flow(e.currentTarget) };
}
