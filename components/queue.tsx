import { ListVideo, Play, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Card } from "@/lib/types";

/** Cards the streamer wants to show. Everybody sees it, only the streamer and the admin control it. */
export function Queue({ cards, onNext, onRemove }: { cards: Card[]; onNext?: () => void; onRemove?: (card: Card) => void }) {
  if (!cards.length) return null;
  return (
    <section aria-labelledby="fronta" className="mb-6 rounded-2xl border border-primary/40 bg-card p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <ListVideo aria-hidden className="size-6 text-primary" />
        <h2 id="fronta" className="text-xl font-semibold">Fronta na stream <span className="text-muted-foreground tabular-nums">{cards.length}</span></h2>
        <p className="text-sm text-muted-foreground">Víc lajků, dřív na řadě.</p>
        {onNext && (
          <Button onClick={onNext} className="ml-auto h-10 px-5">
            <Play className="fill-current" /> Pustit další
          </Button>
        )}
      </div>
      <ol className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {cards.map((c) => (
          <li key={c.id} className="flex w-60 shrink-0 items-center gap-2 rounded-xl border bg-background/60 p-2">
            <span className="min-w-8 rounded-md bg-primary px-1.5 py-0.5 text-center font-bold text-primary-foreground tabular-nums">{c.number}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{c.title ?? new URL(c.url).hostname.replace(/^www\./, "")}</span>
              <span className="text-xs text-muted-foreground tabular-nums">Líbí se: {c.likes}</span>
            </span>
            {onRemove && (
              <Button size="sm" variant="ghost" aria-label={`Dát kartu ${c.number} z fronty pryč`} onClick={() => onRemove(c)}>
                <X />
              </Button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
