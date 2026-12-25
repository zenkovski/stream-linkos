"use client";

import { useState } from "react";
import { time, type Point } from "@/lib/format";

const visitsWord = (n: number) => (n === 1 ? "návštěva" : n > 1 && n < 5 ? "návštěvy" : "návštěv");

/** A clean top for the axis: 7 -> 8, 23 -> 40, 130 -> 200. Always even, so the middle line is a whole number. */
export function axisTop(max: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(max, 1)));
  return Math.max(2, [1, 2, 4, 6, 8, 10].map((n) => n * power).find((n) => n >= max && n % 2 === 0) ?? 2);
}

/** Visits in time. The mouse, a finger or the arrow keys show the numbers of one day. */
export function VisitsChart({ points, title }: { points: Point[]; title: string }) {
  const [on, setOn] = useState<number | null>(null);
  const top = axisTop(Math.max(...points.map((p) => p.visits)));
  const x = (i: number) => (points.length > 1 ? (i / (points.length - 1)) * 100 : 50);
  const y = (n: number) => 100 - (n / top) * 100;
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.visits)}`).join("");
  const step = Math.ceil(points.length / 8);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setOn(Math.max(0, Math.min(points.length - 1, Math.round(((e.clientX - box.left) / box.width) * (points.length - 1)))));
  };
  const p = on === null ? null : points[on];
  return (
    <div className="flex gap-3 text-xs text-muted-foreground tabular-nums">
      <div className="flex h-56 flex-col justify-between text-right" aria-hidden>
        {[top, top / 2, 0].map((n) => <span key={n} className="-my-2 leading-4">{n}</span>)}
      </div>
      <div className="min-w-0 flex-1">
        <div
          role="slider"
          tabIndex={0}
          aria-label={title}
          aria-valuemin={0}
          aria-valuemax={points.length - 1}
          aria-valuenow={on ?? points.length - 1}
          aria-valuetext={((q) => `${q.label}: ${q.visits} ${visitsWord(q.visits)}, průměrně ${time(q.seconds)}`)(p ?? points[points.length - 1])}
          className="relative h-56 cursor-crosshair touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setOn(null)}
          onBlur={() => setOn(null)}
          onKeyDown={(e) => {
            const by = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
            if (!by) return;
            e.preventDefault();
            setOn(Math.max(0, Math.min(points.length - 1, (on ?? points.length - 1) + by)));
          }}
        >
          {[0, 50, 100].map((t) => <span key={t} className="absolute inset-x-0 h-px bg-border" style={{ top: `${t}%` }} />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full overflow-visible">
            <path d={`${line}L${x(points.length - 1)},100L${x(0)},100z`} fill="var(--primary)" opacity=".1" />
            <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {p && on !== null && (
            <>
              <span className="absolute inset-y-0 w-px bg-muted-foreground/60" style={{ left: `${x(on)}%` }} />
              <span className="absolute size-3 -translate-1/2 rounded-full border-2 border-card bg-primary" style={{ left: `${x(on)}%`, top: `${y(p.visits)}%` }} />
              <div className={`pointer-events-none absolute top-1 z-10 rounded-lg border bg-popover px-3 py-2 text-sm whitespace-nowrap shadow-lg ${x(on) > 50 ? "-translate-x-[calc(100%+12px)]" : "translate-x-3"}`} style={{ left: `${x(on)}%` }}>
                <p>{p.label}</p>
                <p className="text-foreground"><strong className="text-base">{p.visits}</strong> {visitsWord(p.visits)}</p>
                <p>průměrně {time(p.seconds)}</p>
              </div>
            </>
          )}
        </div>
        <div className="relative mt-2 h-4" aria-hidden>
          {points.map((q, i) =>
            (points.length - 1 - i) % step === 0 ? (
              <span key={i} className={`absolute whitespace-nowrap ${((points.length - 1 - i) / step) % 2 ? "max-sm:hidden" : ""} ${i === points.length - 1 ? "-translate-x-full" : i ? "-translate-x-1/2" : ""}`} style={{ left: `${x(i)}%` }}>{q.label}</span>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}
