"use client";

// Shaders 201 "Láva", 218 "Dvě lávy" and 202 "Světelné vlny" (npm `shaders`, MIT, WebGPU). Phones and browsers without WebGPU get the light version in backdrop.tsx.
import { useEffect, useRef, useSyncExternalStore } from "react";
import { LAVA, LOOK_EVENT, onLook, type Look } from "@/lib/look";

type Colors = (typeof LAVA)[Look["theme"]];
type Props = Record<string, unknown>;

// The picture is soft, so it is drawn at half size and stretched: a quarter of the work.
const SHRINK = 2;

function recipe(effect: string, p: Colors, move: number) {
  const blob = (id: string, props: Props) => ({
    type: "Blob",
    id,
    props: { colorA: p.m, colorB: p.a, highlightColor: p.h, size: 0.62, deformation: 0.9, softness: 0.9, highlightIntensity: 0.55, speed: 0.5 * move, seed: 3, center: { x: 0.82, y: 1 }, colorSpace: "oklab", ...props },
  });
  const wave = (id: string, color: string, props: Props) => ({
    type: "SineWave",
    id,
    props: { color, position: { x: 0.62, y: 0.78 }, amplitude: 0.6, thickness: 1.1, softness: 0.55, frequency: 0.4, angle: 8, speed: 0.35 * move, ...props },
  });
  const layers =
    effect === "vlny"
      ? [
          wave("w1", p.m, {}),
          wave("w2", p.a, { position: { x: 0.45, y: 0.66 }, amplitude: 0.5, thickness: 0.9, softness: 0.54, frequency: 0.45, angle: -6, speed: 0.3 * move, blendMode: "normal-oklch" }),
          { type: "WaveDistortion", id: "dist", props: { angle: 299, frequency: 0.6, strength: 0.5, speed: 0.4 * move, edges: "mirror" } },
        ]
      : effect === "dvelavy"
        ? [blob("b1", { size: 0.75, center: { x: 0.12, y: 0.9 } }), blob("b2", { colorA: p.d, colorB: p.x, size: 0.6, seed: 9, center: { x: 0.92, y: 0.12 } })]
        : [blob("b1", {})];
  return [{ type: "SolidColor", id: "base", props: { color: p.d } }, ...layers, { type: "FilmGrain", id: "grain", props: { strength: 0.04, animated: false } }];
}

const read = () => {
  const { effect, theme } = document.documentElement.dataset;
  return effect && effect !== "nic" ? `${effect} ${theme}` : "";
};

export function Lava() {
  const look = useSyncExternalStore(onLook, read, () => "");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!look) return;
    const [effect, theme] = look.split(" ") as [Look["effect"], Look["theme"]];
    const root = document.documentElement;
    const lite = () => {
      if (root.dataset.gpu === "off") return;
      root.dataset.gpu = "off";
      window.dispatchEvent(new Event(LOOK_EVENT));
    };
    if (!("gpu" in navigator) || innerWidth < 760) return lite();
    let dead = false, stop = () => {};
    const canvas = document.createElement("canvas"); // a fresh one each time: a canvas cannot be reused after destroy
    canvas.style.cssText = `width:${100 / SHRINK}%;height:${100 / SHRINK}%;display:block;transform:scale(${SHRINK});transform-origin:0 0`;
    box.current!.append(canvas);
    const speed = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;
    (async () => {
      const { createShader } = await import("shaders/js"); // 2.5 MB, loaded only when a shader is on
      if (dead) return;
      let failed = false;
      const shader = await createShader(
        canvas,
        { components: recipe(effect, LAVA[theme], speed) },
        { disableTelemetry: true, onError: () => { failed = true; } },
      );
      stop = () => shader?.destroy();
      if (dead) return stop();
      if (failed) throw new Error("shader failed");
    })().catch(() => {
      canvas.remove();
      if (!dead) lite();
    });
    return () => {
      dead = true;
      stop();
      canvas.remove();
    };
  }, [look]);

  return <div ref={box} aria-hidden className="lava pointer-events-none absolute inset-x-0 top-0 -z-1 h-[min(100svh,860px)] w-full" />;
}
