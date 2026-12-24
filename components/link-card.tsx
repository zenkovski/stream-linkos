import { Check, ExternalLink, EyeOff, ListPlus, ListX, Maximize2, Play, ThumbsDown, ThumbsUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { embedFor } from "@/lib/embed";
import type { Card } from "@/lib/types";

export const PLATFORMS: Record<string, string> = {
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X",
  instagram: "Instagram",
  image: "Obrázky",
  other: "Web",
};

function ago(iso: string, now: number) {
  const min = Math.floor((now - Date.parse(iso)) / 60_000);
  if (min < 1) return "teď";
  if (min < 60) return `před ${min} min`;
  if (min < 1440) return `před ${Math.floor(min / 60)} h`;
  return `před ${Math.floor(min / 1440)} d`;
}

type Props = {
  card: Card;
  now: number | null;
  vote: number;
  seen: boolean;
  /** null = this visitor is the streamer */
  streamerName: string | null;
  onPlay: () => void;
  onSeen: (value: boolean) => void;
  onVote: (value: 1 | -1) => void;
  /** Only for the streamer and the admin. */
  onQueue?: () => void;
  /** Only for the admin. */
  onHide?: () => void;
};

export function LinkCard({ card, now, vote, seen, streamerName, onPlay, onSeen, onVote, onQueue, onHide }: Props) {
  const { hostname, pathname } = new URL(card.url);
  const host = hostname.replace(/^www\./, "");
  const picture = card.platform === "image";
  const web = card.platform === "other" || picture;
  // Without a preview, the address says at least where the link goes.
  const title = card.title ?? (card.preview === "loading" ? "Načítám náhled…" : web ? host + (pathname === "/" ? "" : pathname) : "Náhled nedostupný");
  const site = card.author ?? host;
  const again = card.sentCount > 1;
  const others = again && card.first ? card.senders.filter((s) => s.username !== card.first) : card.senders;
  const names = others.map((s) => (s.count > 1 ? `${s.username} (${s.count}×)` : s.username));
  const playable = picture ? !!card.thumbUrl : !!embedFor(card.platform, card.url);
  const image = card.thumbUrl ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={card.thumbUrl} alt="" loading="lazy" decoding="async" className={`absolute inset-0 size-full object-contain ${seen ? "opacity-50" : ""}`} />
  ) : (
    // No picture: the text of the post is the preview.
    <span className={`absolute inset-0 flex items-center px-4 pt-10 pb-11 text-left ${seen ? "opacity-50" : ""}`}>
      <span className="line-clamp-3 font-heading text-base leading-snug font-semibold break-words">{title}</span>
    </span>
  );
  const thumb = (value: 1 | -1, count: number, label: string, Icon: typeof ThumbsUp) => (
    <Button size="sm" variant={vote === value ? "default" : "outline"} aria-pressed={vote === value} aria-label={`${label}: ${count}`} onClick={() => onVote(value)}>
      <Icon /> <span className="tabular-nums">{count}</span>
    </Button>
  );
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary/60">
      <div className="relative aspect-2/1 bg-muted sm:aspect-video">
        {playable ? (
          <button type="button" onClick={onPlay} aria-label={picture ? `Zvětšit obrázek ${card.number}` : `Přehrát: ${title}`} className="group absolute inset-0 cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset">
            {image}
            <span className="absolute right-2 bottom-2 flex size-9 items-center justify-center rounded-full bg-black/75 text-white group-hover:bg-primary group-hover:text-primary-foreground">
              {picture ? <Maximize2 className="size-4" /> : <Play className="size-4 fill-current" />}
            </span>
          </button>
        ) : (
          image
        )}
        <span className="pointer-events-none absolute top-2 left-2 min-w-9 rounded-md bg-primary px-2 py-0.5 text-center text-lg font-bold text-primary-foreground tabular-nums">
          {card.number}
        </span>
        {card.queuedAt && <span className="pointer-events-none absolute top-2 right-2 rounded-md bg-black/75 px-2 py-1 text-sm font-semibold text-white">Ve frontě</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-2.5">
        <h2 className={card.thumbUrl && !picture ? "line-clamp-2 leading-snug font-medium break-words" : "sr-only"} title={title}>
          {title}
        </h2>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary" className="max-w-full">
            <span className="truncate">{web ? host : PLATFORMS[card.platform]}</span>
          </Badge>
          {!(web && site === host) && <span className="truncate">{site}</span>}
        </div>
        {card.description && card.description !== card.title && (
          <p className="line-clamp-2 text-sm break-words text-muted-foreground" title={card.description}>{card.description}</p>
        )}
        <p className="text-sm break-words" title={card.senders.map((s) => s.username).join(", ")}>
          <strong className={`tabular-nums ${again ? "text-primary" : ""}`}>{again && "Už tu bylo, "}{card.sentCount}× posláno</strong>{" "}
          <span className="text-muted-foreground">
            {again && card.first && `První ${card.first}${names.length ? ", pak " : ""}`}
            {names.slice(0, 5).join(", ")}
            {names.length > 5 && ` a další ${names.length - 5}`}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {now && (
            <>
              {ago(card.firstSeenAt, now)}
              {card.sentCount > 1 && <>, naposledy {ago(card.lastSeenAt, now)}</>}
            </>
          )}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
          {thumb(1, card.likes, "Líbí se", ThumbsUp)}
          {thumb(-1, card.dislikes, "Nelíbí se", ThumbsDown)}
          {onQueue && (
            <Button size="sm" variant={card.queuedAt ? "default" : "outline"} aria-pressed={!!card.queuedAt} aria-label={`Fronta, karta ${card.number}`} title={card.queuedAt ? "Dát z fronty pryč" : "Dát do fronty"} onClick={onQueue}>
              {card.queuedAt ? <ListX /> : <ListPlus />} Fronta
            </Button>
          )}
          {onHide && (
            <Button size="sm" variant="ghost" aria-label={`Skrýt kartu ${card.number}`} onClick={onHide}>
              <EyeOff />
            </Button>
          )}
          <a
            href={card.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSeen(true)}
            onAuxClick={(e) => e.button === 1 && onSeen(true)}
            className={`${buttonVariants({ variant: "outline", size: "sm" })} ml-auto`}
          >
            <ExternalLink /> Originál
          </a>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 border-t pt-2 text-sm">
          <button
            type="button"
            aria-pressed={seen}
            onClick={() => onSeen(!seen)}
            className={`flex cursor-pointer items-center gap-1.5 rounded py-1 hover:underline ${seen ? "font-medium" : "text-muted-foreground"}`}
          >
            <span className={`flex size-4 items-center justify-center rounded border ${seen ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground"}`}>
              {seen && <Check className="size-3" strokeWidth={3} />}
            </span>
            Zobrazeno
          </button>
          {streamerName && (
            <span className={`truncate ${card.seenByStreamer ? "font-medium text-primary" : "text-muted-foreground"}`}>
              {streamerName}: {card.seenByStreamer ? "zobrazeno" : "zatím ne"}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
