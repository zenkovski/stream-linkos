"use client";

import { useEffect, useRef, useState } from "react";
import { AskConsent } from "@/components/ask-consent";
import { useLive } from "@/components/live";
import { LinkCard, PLATFORMS } from "@/components/link-card";
import { Player } from "@/components/player";
import { Queue } from "@/components/queue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { postJson, remove } from "@/lib/client";
import { embedFor } from "@/lib/embed";
import { queueOf } from "@/lib/queue";
import { setSeen, useSeen } from "@/lib/seen";
import type { Card, FeedData } from "@/lib/types";

const SORTS = { newest: "Nejnovější", most: "Nejčastější", oldest: "Nejstarší" } as const;
const ORDER: Record<keyof typeof SORTS, (a: Card, b: Card) => number> = {
  newest: (a, b) => b.number - a.number,
  most: (a, b) => b.sentCount - a.sentCount || b.number - a.number,
  oldest: (a, b) => a.number - b.number,
};

type Props = { slug: string; streamerName: string; canAdd: boolean; isStreamer: boolean; initial: FeedData };

export function Feed({ slug, streamerName, canAdd, isStreamer, initial }: Props) {
  const [cards, setCards] = useState(initial.cards);
  const [mine, setMine] = useState(initial.mine);
  const [now, setNow] = useState<number | null>(null);
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<keyof typeof SORTS>("newest");
  const [playing, setPlaying] = useState<Card | null>(null);
  const [show, setShow] = useState(false); // the window plays the queue
  const [error, setError] = useState("");
  const { source, touch, round } = useLive();
  const seen = useSeen();
  const lastRound = useRef(round);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 10_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const put = (card: Card) => setCards((old) => [...(card.hidden ? [] : [card]), ...old.filter((c) => c.id !== card.id)].sort(ORDER.newest).slice(0, 500));

  useEffect(() => {
    if (!source) return;
    const onCard = (e: MessageEvent) => {
      setNow(Date.now());
      touch(Date.now());
      put(JSON.parse(e.data));
    };
    // Load the list again after each (re)connect and each click on refresh, so no card is missing.
    const reload = async () => {
      const res = await fetch(`/api/channels/${slug}/links`, { cache: "no-store" }).catch(() => null);
      const clicked = lastRound.current !== round;
      lastRound.current = round;
      if (!res?.ok) return clicked && setError("Aktualizace se nepovedla. Server neodpovídá.");
      const data: FeedData = await res.json();
      setCards(data.cards);
      setMine(data.mine);
      setError("");
      setNow(Date.now());
      touch(Date.now());
    };
    source.addEventListener("card", onCard);
    source.addEventListener("open", reload);
    if (source.readyState === EventSource.OPEN || lastRound.current !== round) void reload();
    return () => {
      source.removeEventListener("card", onCard);
      source.removeEventListener("open", reload);
    };
  }, [slug, source, round, touch]);

  const fail = (e: Error) => setError(e.message);

  function markSeen(card: Card, value: boolean) {
    if (!isStreamer) return setSeen(card.id, value);
    if (card.seenByStreamer !== value) postJson<Card>(`/api/links/${card.id}/seen`, { seen: value }).then(put).catch(fail);
  }

  function vote(card: Card, value: 1 | -1) {
    const next = mine[card.id] === value ? 0 : value; // a second click takes the vote back
    postJson<Card>(`/api/links/${card.id}/vote`, { value: next })
      .then((c) => {
        setMine((old) => ({ ...old, [card.id]: next }));
        setError("");
        put(c);
      })
      .catch(fail);
  }

  const queue = queueOf(cards);
  const control = isStreamer || canAdd;

  function setQueued(card: Card, queued: boolean, played = false) {
    put({ ...card, queuedAt: queued ? new Date().toISOString() : null });
    postJson<Card>(`/api/links/${card.id}/queue`, { queued, played }).then(put, (e: Error) => {
      put(card);
      fail(e);
    });
  }

  function playNext() {
    const [next] = queue;
    if (!next) return;
    setPlaying(next);
    setShow(true);
    setQueued(next, false, true);
    if (!isStreamer) setSeen(next.id, true);
  }

  const platforms = Object.keys(PLATFORMS).filter((p) => cards.some((c) => c.platform === p));
  const active = platforms.includes(filter) ? filter : "all";
  const shown = cards.filter((c) => active === "all" || c.platform === active).sort(ORDER[sort]);

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
      {canAdd && <AddLink slug={slug} />}
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
      {cards.some((c) => embedFor(c.platform, c.url)) && <AskConsent />}
      <Queue cards={queue} onNext={control ? playNext : undefined} onRemove={control ? (c) => setQueued(c, false) : undefined} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
      {cards.length > 0 && (
        <div role="group" aria-label="Seřadit" className="seg glass">
          {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((k) => (
            <Button key={k} variant={k === sort ? "default" : "ghost"} aria-pressed={k === sort} onClick={() => setSort(k)}>
              {SORTS[k]}
            </Button>
          ))}
        </div>
      )}
      {platforms.length > 1 && (
        <div role="group" aria-label="Odkud" className="seg glass sm:ml-auto">
          {["all", ...platforms].map((p) => (
            <Button key={p} variant={p === active ? "default" : "ghost"} aria-pressed={p === active} onClick={() => setFilter(p)}>
              {p === "all" ? "Vše" : PLATFORMS[p]}
            </Button>
          ))}
        </div>
      )}
      </div>
      {cards.length === 0 ? (
        <div className="mx-auto max-w-md py-24 text-center">
          <h1 className="text-xl font-semibold">Zatím žádný odkaz</h1>
          <p className="mt-2 text-muted-foreground">Až někdo pošle odkaz do chatu, karta se tu sama objeví.</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
          {shown.map((c) => (
            <LinkCard
              key={c.id}
              card={c}
              now={now}
              vote={mine[c.id] ?? 0}
              seen={isStreamer ? c.seenByStreamer : seen.has(c.id)}
              streamerName={isStreamer ? null : streamerName}
              onPlay={() => {
                setPlaying(c);
                setShow(false);
                markSeen(c, true);
              }}
              onSeen={(value) => markSeen(c, value)}
              onVote={(value) => vote(c, value)}
              onQueue={control ? () => setQueued(c, !c.queuedAt) : undefined}
              onHide={canAdd ? () => confirm(`Skrýt kartu ${c.number} pro všechny? Vrátit to v appce nejde.`) && remove(`/api/links/${c.id}`).catch(fail) : undefined}
            />
          ))}
        </ul>
      )}
      {playing && <Player key={playing.id} card={playing} onNext={show ? playNext : undefined} waiting={queue.length} onClose={() => setPlaying(null)} />}
    </main>
  );
}

function AddLink({ slug }: { slug: string }) {
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setError("");
    try {
      await postJson("/api/links", { slug, url: data.get("url"), username: data.get("username") });
      (form.elements.namedItem("url") as HTMLInputElement).value = "";
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form onSubmit={submit} className="mb-4 flex flex-wrap items-center gap-2">
      {error && (
        <span role="alert" className="text-sm text-destructive">
          {error}
        </span>
      )}
      <Input name="url" aria-label="Odkaz" placeholder="Přidat odkaz ručně" required autoComplete="off" className="w-72" />
      <Input name="username" aria-label="Kdo ho poslal" placeholder="Kdo ho poslal" autoComplete="off" className="w-32" />
      <Button type="submit">Přidat</Button>
    </form>
  );
}
