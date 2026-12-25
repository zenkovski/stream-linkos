"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type PointerEvent } from "react";

const SLOW = 0.3; // speed under the mouse
const GAP = 16;

type Props = { seconds: number; children: React.ReactNode };

/** Not on the page of a channel: there it only takes attention from the cards. */
export function StripTrack(props: Props) {
  return usePathname().startsWith("/c/") ? null : <Track {...props} />;
}

/**
 * Moves its two equal lists round (CSS animation "strip"). The mouse or a finger can drag them.
 * Our own frames run only during a drag and until the strip has its normal speed again.
 */
function Track({ seconds, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const s = useRef({ down: false, moved: false, hover: false, x: 0, left: 0, speed: 0, last: 0, frame: 0, width: 1, moves: [] as Animation[] });
  useEffect(() => {
    const state = s.current;
    return () => cancelAnimationFrame(state.frame);
  }, []);

  const total = seconds * 1000;

  /** Moves the strip by `px` (plus = to the right). */
  function shift(px: number) {
    const { moves, width } = s.current;
    if (!moves.length) return void (box.current!.scrollLeft -= px); // the visitor wants less motion
    const time = Number(moves[0].currentTime ?? 0) - (px / width) * total;
    const at = ((time % total) + total) % total;
    for (const a of moves) a.currentTime = at;
  }

  function frame(now: number) {
    const c = s.current;
    const dt = Math.min(Math.max(now - c.last, 1), 50);
    c.last = now;
    if (c.down) {
      // Follow the mouse softly: its events do not come evenly, the picture must.
      const step = c.left * (1 - Math.exp(-dt / 35));
      c.left -= step;
      c.speed += (step / dt - c.speed) * (1 - Math.exp(-dt / 60));
      shift(step);
    } else {
      // Let go: the strip slides on and slows to its own speed.
      const own = c.moves.length ? (-c.width / total) * (c.hover ? SLOW : 1) : 0;
      c.speed = own + (c.speed - own) * Math.exp(-dt / 260);
      if (Math.abs(c.speed - own) < 0.004) return stop();
      shift(c.speed * dt);
    }
    c.frame = requestAnimationFrame(frame);
  }

  /** Gives the strip back to the CSS animation. */
  function stop() {
    s.current.frame = 0;
    for (const a of s.current.moves) a.playbackRate = s.current.hover ? SLOW : 1;
  }

  /** Takes the strip over from the CSS animation, from the speed it has now. */
  function start() {
    const c = s.current;
    if (c.frame) return;
    const lists = [...box.current!.children];
    c.moves = lists.flatMap((ul) => ul.getAnimations());
    c.width = lists[0].getBoundingClientRect().width + GAP;
    c.speed = c.moves.length ? (-c.width / total) * c.moves[0].playbackRate : 0;
    for (const a of c.moves) a.playbackRate = 0;
    c.last = performance.now();
    c.frame = requestAnimationFrame(frame);
  }

  function hover(on: boolean) {
    s.current.hover = on;
    start();
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const c = s.current;
    if (!c.down) return;
    if (!c.moved) {
      if (Math.abs(e.clientX - c.x) < 5) return; // still a click
      c.moved = true;
      box.current!.setPointerCapture(e.pointerId);
      box.current!.classList.add("dragging");
    }
    c.left += e.clientX - c.x;
    c.x = e.clientX;
  }

  function end() {
    s.current.down = false;
    s.current.left = 0;
    box.current!.classList.remove("dragging");
  }

  return (
    <div
      ref={box}
      className="strip"
      style={{ "--time": `${seconds}s` } as React.CSSProperties}
      onPointerEnter={(e) => e.pointerType === "mouse" && hover(true)}
      onPointerLeave={(e) => {
        if (!s.current.moved) end();
        if (e.pointerType === "mouse") hover(false);
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        Object.assign(s.current, { down: true, moved: false, x: e.clientX, left: 0 });
        start();
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => s.current.moved && (e.preventDefault(), e.stopPropagation())} // a drag must not open a channel
    >
      {children}
    </div>
  );
}
