// Counts visits of the web for the admin. It uses no cookies and saves no address.
import { randomUUID } from "node:crypto";
import { db } from "./db";
import { dailyVisitor } from "./limits";

export const KEEP_DAYS = 90;
export const DIRECT = "Přímo";
const PAUSE = 30 * 60_000; // who comes back sooner is still in the same visit
const MAX_BEAT = 75; // seconds in one report, the page sends one each 30 s

type Visit = { id: string; at: Date; source: string; entry: string; device: string; country: string; pages: number; seconds: number };
type Open = { visit: Visit; last: number; changed: boolean };
type State = { visits: Map<string, Open>; people: Map<string, string>; pages: Map<string, { views: number; seconds: number }>; timer?: NodeJS.Timeout; writing: Promise<unknown> };

// Next.js can load this file more than once. The state must exist only once.
const g = globalThis as unknown as { linkosStats?: State };
const state: State = (g.linkosStats ??= { visits: new Map(), people: new Map(), pages: new Map(), writing: Promise.resolve() });

export const pragueDay = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Prague" });

const NAMES: [RegExp, string][] = [
  [/(^|\.)google\.|googlequicksearchbox/, "Google"], [/(^|\.)kick\.com$/, "Kick"], [/discord/, "Discord"], [/^(t\.co|x\.com|twitter\.com)$/, "X"],
  [/facebook|^fb\./, "Facebook"], [/instagram/, "Instagram"], [/youtu\.?be/, "YouTube"], [/tiktok/, "TikTok"], [/twitch/, "Twitch"], [/reddit/, "Reddit"],
  [/(^|\.)seznam\.cz$/, "Seznam"], [/(^|\.)bing\.com$/, "Bing"], [/github/, "GitHub"], [/linkedin|^lnkd\.in$/, "LinkedIn"], [/whatsapp/, "WhatsApp"], [/telegram|^t\.me$/, "Telegram"],
];
/** "l.facebook.com" -> "Facebook". A visitor sends this text, so it must be short and plain. */
export function sourceName(raw: unknown): string {
  const text = typeof raw === "string" ? raw.toLowerCase().replace(/[^a-z0-9._-]/g, "").replace(/^www\./, "").slice(0, 40) : "";
  return text ? (NAMES.find(([re]) => re.test(text))?.[1] ?? text) : DIRECT;
}

export const isBot = (ua: string) => !ua || /bot|crawl|spider|preview|headless|lighthouse|curl|python|monitor/i.test(ua);
export const deviceOf = (ua: string) => (/ipad|tablet|android(?!.*mobile)/i.test(ua) ? "Tablet" : /mobi|iphone|android/i.test(ua) ? "Mobil" : "Počítač");

const PAGES = new Set(["/", "/kanaly", "/navrhy", "/proc", "/jak-to-funguje", "/soukromi"]);
/** Only pages that exist, so nobody can fill the table with invented ones. */
export async function knownPage(raw: unknown): Promise<string | null> {
  if (typeof raw !== "string") return null;
  if (PAGES.has(raw)) return raw;
  const slug = raw.match(/^\/c\/([\w-]{1,40})(?:\/chat)?$/)?.[1];
  return slug && (await db.channel.findUnique({ where: { slug }, select: { id: true } })) ? raw : null;
}

function count(page: string, views: number, seconds: number) {
  const key = `${pragueDay(new Date())} ${page}`;
  const row = state.pages.get(key) ?? { views: 0, seconds: 0 };
  state.pages.set(key, { views: row.views + views, seconds: row.seconds + seconds });
  state.timer ??= setInterval(() => void flush().catch((e) => console.error("[stats]", String(e))), 20_000).unref();
}

/** A page was opened from outside, or loaded again. Returns the number of the visit. The page keeps it only in its memory. */
export function startVisit(page: string, from: unknown, person: string, ua: string, country: string | null): string {
  const now = Date.now();
  const { id: key } = dailyVisitor("web", `${person} ${ua}`);
  const known = state.visits.get(state.people.get(key) ?? "");
  count(page, 1, 0);
  if (known && now - known.last < PAUSE) {
    Object.assign(known, { last: now, changed: true });
    known.visit.pages++;
    return known.visit.id;
  }
  const visit = { id: randomUUID(), at: new Date(now), source: sourceName(from), entry: page, device: deviceOf(ua), country: /^[A-Z]{2}$/.test(country ?? "") && country !== "XX" ? country! : "", pages: 1, seconds: 0 };
  state.visits.set(visit.id, { visit, last: now, changed: true });
  state.people.set(key, visit.id);
  return visit.id;
}

/** The visitor went to another page, or spent some time on this one. */
export async function continueVisit(id: string, page: string, view: boolean, seconds: number) {
  const now = Date.now();
  let open = state.visits.get(id);
  if (!open) {
    // The server started again in the middle of the visit.
    const visit = /^[\da-f-]{36}$/.test(id) ? await db.siteVisit.findUnique({ where: { id } }) : null;
    if (!visit || now - visit.at.getTime() > 86_400_000) return;
    open = state.visits.get(id) ?? { visit, last: now - 30_000, changed: false };
    state.visits.set(id, open);
  }
  // Nobody can report more time than really passed.
  const time = Math.round(Math.max(0, Math.min(seconds || 0, MAX_BEAT, (now - open.last) / 1000 + 2)));
  if (view) open.visit.pages++;
  open.visit.seconds += time;
  Object.assign(open, { last: now, changed: true });
  count(page, view ? 1 : 0, time);
}

/** Visitors that have the web on the screen now. */
export const onlineNow = () => [...state.visits.values()].filter((o) => o.last > Date.now() - 60_000).length;

/** Writes everything new to the database, in one go. */
export function flush(): Promise<unknown> {
  const run = async () => {
    const changed = [...state.visits.values()].filter((o) => o.changed);
    const pages = [...state.pages];
    state.pages.clear();
    for (const o of changed) o.changed = false;
    if (changed.length || pages.length)
      await db.$transaction([
        ...changed.map(({ visit }) => db.siteVisit.upsert({ where: { id: visit.id }, create: { ...visit }, update: { pages: visit.pages, seconds: visit.seconds } })),
        ...pages.map(([key, { views, seconds }]) => {
          const [day, page] = key.split(" ");
          return db.pageStat.upsert({ where: { day_page: { day, page } }, create: { day, page, views, seconds }, update: { views: { increment: views }, seconds: { increment: seconds } } });
        }),
      ]);
    for (const [id, o] of state.visits) if (o.last < Date.now() - PAUSE && !o.changed) state.visits.delete(id);
    for (const [key, id] of state.people) if (!state.visits.has(id)) state.people.delete(key);
  };
  return (state.writing = state.writing.catch(() => {}).then(run));
}

export async function cleanOldVisits() {
  const old = new Date(Date.now() - KEEP_DAYS * 86_400_000);
  await db.siteVisit.deleteMany({ where: { at: { lt: old } } });
  await db.pageStat.deleteMany({ where: { day: { lt: pragueDay(old) } } });
}
