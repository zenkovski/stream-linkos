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
    const from = d.style.opacity === "1" ? d.getBoundingClientRect() : null; // where it is now, also in the middle of a move
    d.getAnimations().forEach((a) => a.cancel());
    d.style.cssText = `opacity:1;width:${el.offsetWidth}px;translate:${el.offsetLeft}px 0`;
    const end = d.getBoundingClientRect();
    if (!from || (from.left === end.left && from.width === end.width) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Only transform moves: the graphics card does it alone, so a busy page cannot slow it down.
    d.animate([{ transform: `translateX(${from.left - end.left}px) scaleX(${from.width / end.width})` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" });
  };
  useEffect(() => {
    flow();
    const size = new ResizeObserver(() => flow());
    size.observe(list.current!);
    return () => size.disconnect();
  }, [path]);
  return { list, drop, flow, follow: (e: PointerEvent<HTMLElement>) => e.pointerType === "mouse" && flow(e.currentTarget) };
}
