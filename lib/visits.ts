import { db } from "./db";
import { dailyVisitor } from "./limits";

const MAX_PER_PLACE = 10; // open pages at once from one address
const MAX_ALL = 600;

// Next.js can load this file more than once. The state must exist only once.
const g = globalThis as unknown as { linkosOpen?: Map<string, Map<string, number>> };
const open = (g.linkosOpen ??= new Map()); // channel -> address -> open pages

/** How many different addresses have the channel open now. */
export const watching = (slug: string) => open.get(slug)?.size ?? 0;

/** Counts an open page. Returns the function that ends it, or null when there are too many. */
export function enter(slug: string, channelId: string, place: string): (() => void) | null {
  let all = 0;
  let same = 0;
  for (const places of open.values())
    for (const [p, n] of places) {
      all += n;
      if (p === place) same += n;
    }
  if (same >= MAX_PER_PLACE || all >= MAX_ALL) return null;
  const places = open.get(slug) ?? new Map<string, number>();
  open.set(slug, places);
  places.set(place, (places.get(place) ?? 0) + 1);
  void save(slug, channelId, place).catch((e) => console.error("[visits]", String(e)));
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const n = (places.get(place) ?? 1) - 1;
    if (n) places.set(place, n);
    else places.delete(place);
  };
}

async function save(slug: string, channelId: string, place: string) {
  const { day, isNew } = dailyVisitor(slug, place);
  const now = watching(slug);
  if (isNew) await db.visit.upsert({ where: { channelId_day: { channelId, day } }, create: { channelId, day, people: 1, peak: now }, update: { people: { increment: 1 } } });
  await db.visit.updateMany({ where: { channelId, day, peak: { lt: now } }, data: { peak: now } });
}
