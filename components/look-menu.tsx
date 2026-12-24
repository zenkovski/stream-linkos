"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { EFFECTS, onLook, setLook, THEMES, type Look } from "@/lib/look";

const DOTS: Record<Look["theme"], string> = { smaragd: "#cdff9b", kick: "#53fc18", tmava: "#0a0a0a", bila: "#ffffff" };
const read = (key: keyof Look) => () => document.documentElement.dataset[key] ?? "";
const none = () => "";

/** Colours and background, two columns. */
export function LookOptions() {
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
    <div className="grid grid-cols-2 gap-3">
      {group("Barvy", "theme", THEMES, theme)}
      {group("Pozadí", "effect", EFFECTS, effect)}
    </div>
  );
}
