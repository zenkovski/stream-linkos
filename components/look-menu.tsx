"use client";

import { Palette } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { EFFECTS, onLook, setLook, THEMES, type Look } from "@/lib/look";

const DOTS: Record<Look["theme"], string> = { smaragd: "#cdff9b", kick: "#53fc18", tmava: "#0a0a0a", bila: "#ffffff" };
const read = (key: keyof Look) => () => document.documentElement.dataset[key] ?? "";
const none = () => "";

export function LookMenu() {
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
  const theme = useSyncExternalStore(onLook, read("theme"), none);
  const effect = useSyncExternalStore(onLook, read("effect"), none);
  const group = (title: string, key: keyof Look, options: Record<string, string>, current: string) => (
    <div role="group" aria-label={title}>
      <p className="mb-1 text-sm text-muted-foreground">{title}</p>
      <div className="grid gap-1">
        {Object.entries(options).map(([k, label]) => (
          <Button key={k} variant={k === current ? "secondary" : "ghost"} aria-pressed={k === current} className="justify-start" onClick={() => setLook(key, k)}>
            {key === "theme" && <span className="size-3.5 rounded-full border border-foreground/40" style={{ background: DOTS[k as Look["theme"]] }} />}
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
  return (
    <details ref={box} className="shrink-0 sm:relative">
      <summary aria-label="Vzhled" className={`${buttonVariants({ variant: "ghost" })} h-9 cursor-pointer rounded-full px-3 list-none [&::-webkit-details-marker]:hidden`}>
        <Palette /> <span className="max-sm:hidden">Vzhled</span>
      </summary>
      <div className="absolute right-0 z-20 mt-3 max-sm:top-full max-sm:mt-1.5 grid w-72 grid-cols-2 gap-3 rounded-2xl border bg-popover p-3 shadow-xl">
        {group("Barvy", "theme", THEMES, theme)}
        {group("Pozadí", "effect", EFFECTS, effect)}
      </div>
    </details>
  );
}
