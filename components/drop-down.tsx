"use client";

import { useEffect, useRef } from "react";

/** A button that opens a panel. It closes on Escape, on a click outside and after a click on a link in it. */
export function DropDown({ label, className, button, panel, onPointerEnter, children }: { label: string; className?: string; button: React.ReactNode; panel: string; onPointerEnter?: React.PointerEventHandler<HTMLElement>; children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) box.current?.removeAttribute("open");
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={box} className={className} onPointerEnter={onPointerEnter}>
      <summary aria-label={label} className="flex h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-2 rounded-full px-3 font-medium transition-colors hover:bg-foreground/10 md:hover:bg-transparent [&::-webkit-details-marker]:hidden">
        {button}
      </summary>
      <div className={`absolute right-0 z-20 rounded-3xl border bg-popover p-3 shadow-xl ${panel}`} onClick={(e) => (e.target as Element).closest("a") && box.current?.removeAttribute("open")}>
        {children}
      </div>
    </details>
  );
}
