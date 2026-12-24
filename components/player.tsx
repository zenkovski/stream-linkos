"use client";

import { ExternalLink, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { embedFor, hasConsent, setConsent } from "@/lib/embed";
import { PLATFORMS } from "@/components/link-card";
import type { Card } from "@/lib/types";

/** Official player in a window over the page. Nothing loads from the platform before the click. */
export function Player({ card, onClose }: { card: Card; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const embed = embedFor(card.platform, card.url);
  const frame = useRef<HTMLIFrameElement>(null);
  const [allowed, setAllowed] = useState(hasConsent);
  const [height, setHeight] = useState<number>();
  // X and Instagram tell us how tall the post is.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      try {
        const d = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        const h = Number(d?.type === "MEASURE" ? d.details?.height : d?.["twttr.embed"]?.method === "twttr.private.resize" ? d["twttr.embed"].params?.[0]?.height : 0);
        if (h > 50) setHeight(Math.ceil(h));
      } catch {}
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const picture = card.platform === "image" ? card.thumbUrl : null; // our own copy, so no consent is needed
  if (!embed && !picture) return null;
  return (
    <dialog
      ref={ref}
      aria-label={card.title ?? "Přehrávač"}
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-none max-w-none overflow-hidden rounded-2xl border bg-card p-0 text-foreground backdrop:bg-black/80"
    >
      <div className="flex items-center justify-between gap-2 p-2">
        <a href={card.url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "ghost" })}>
          <ExternalLink /> Otevřít originál
        </a>
        <Button variant="ghost" onClick={onClose}>
          <X /> Zavřít
        </Button>
      </div>
      {picture ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={picture} alt={`Obrázek z karty ${card.number}`} className="mx-auto max-h-[82svh] max-w-[94vw] object-contain" />
      ) : !allowed ? (
        <div className="w-[min(94vw,460px)] p-6">
          <p className="text-lg font-semibold">Pustit obsah z {PLATFORMS[card.platform]}?</p>
          <p className="mt-2 text-muted-foreground">
            Načte se přímo od nich. Uvidí tvoji IP adresu a můžou použít svoje cookies. Volbu si zapamatujeme pro všechny přehrávače, zrušíš ji na stránce Soukromí.
          </p>
          <Button
            className="mt-5"
            onClick={() => {
              setConsent(true);
              setAllowed(true);
            }}
          >
            Souhlasím, pustit
          </Button>
        </div>
      ) : (
      <iframe
        ref={frame}
        style={{ height }}
        src={embed!.src}
        title={card.title ?? "Přehrávač"}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={`${embed!.box} max-h-[82svh] max-w-full`}
      />
      )}
    </dialog>
  );
}
