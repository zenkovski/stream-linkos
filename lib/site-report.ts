import { db } from "./db";
import type { Point } from "./format";
import { flush, onlineNow, pragueDay } from "./site-stats";

export const RANGES = [[1, "Dnes"], [7, "7 dní"], [30, "30 dní"], [90, "90 dní"]] as const;
export type Row = { name: string; count: number; seconds: number };

export function pageName(page: string): string {
  const fixed: Record<string, string> = { "/": "Domů", "/kanaly": "Kanály", "/navrhy": "Nápady", "/proc": "Proč", "/jak-to-funguje": "Jak to funguje", "/soukromi": "Soukromí" };
  const [, , slug, chat] = page.split("/");
  return fixed[page] ?? (chat ? `${slug}: chat` : slug);
}

const LENGTHS: [string, number][] = [["do 10 s", 10], ["10–60 s", 60], ["1–5 min", 300], ["5–30 min", 1800], ["přes 30 min", Infinity]];
const hourOf = (d: Date) => Number(d.toLocaleString("en-GB", { timeZone: "Europe/Prague", hour: "2-digit", hourCycle: "h23" }));
const average = (sum: number, n: number) => (n ? sum / n : 0);

export async function report(range: number) {
  await flush();
  const now = Date.now();
  // Noon of each day, so the change to summer time cannot skip one.
  const noon = Date.parse(`${pragueDay(new Date(now))}T12:00:00Z`);
  const days = Array.from({ length: range * 2 }, (_, i) => new Date(noon - (range * 2 - 1 - i) * 86_400_000).toISOString().slice(0, 10));
  const current = new Set(days.slice(range));
  const [all, pages, first] = await Promise.all([
    db.siteVisit.findMany({ where: { at: { gte: new Date(now - (range * 2 + 1) * 86_400_000) } }, orderBy: { at: "desc" }, take: 100_000 }),
    db.pageStat.groupBy({ by: ["page"], where: { day: { in: [...current] } }, _sum: { views: true, seconds: true } }),
    db.siteVisit.findFirst({ orderBy: { at: "asc" }, select: { at: true } }),
  ]);
  const withDay = all.map((v) => ({ ...v, day: pragueDay(v.at) }));
  const visits = withDay.filter((v) => current.has(v.day));
  // Only up to the same hour, because today is not over yet.
  const before = withDay.filter((v) => !current.has(v.day) && v.day >= days[0] && v.at.getTime() <= now - range * 86_400_000);

  const group = (key: (v: (typeof visits)[number]) => string): Row[] => {
    const rows = new Map<string, Row>();
    for (const v of visits) {
      const row = rows.get(key(v)) ?? { name: key(v), count: 0, seconds: 0 };
      row.count++;
      row.seconds += v.seconds;
      rows.set(row.name, row);
    }
    return [...rows.values()].map((r) => ({ ...r, seconds: average(r.seconds, r.count) })).sort((a, b) => b.count - a.count);
  };
  const point = (label: string, list: typeof visits): Point => ({ label, visits: list.length, seconds: average(list.reduce((n, v) => n + v.seconds, 0), list.length) });
  const byHour = Array.from({ length: 24 }, (_, h) => point(`${h}:00`, visits.filter((v) => hourOf(v.at) === h)));
  const numbers = (list: typeof visits) => ({ visits: list.length, seconds: average(list.reduce((n, v) => n + v.seconds, 0), list.length), pages: average(list.reduce((n, v) => n + v.pages, 0), list.length) });
  const lands = new Intl.DisplayNames("cs", { type: "region" });
  const land = (code: string) => (code && lands.of(code)) || "Neznámá";
  return {
    online: onlineNow(),
    since: first?.at ?? null,
    now: numbers(visits),
    before: before.length ? numbers(before) : null,
    line: range === 1 ? byHour.slice(0, Math.max(2, hourOf(new Date(now)) + 1)) : // the next hours are not zero, they are not here yet
      days.slice(range).map((day) => point(`${Number(day.slice(8))}. ${Number(day.slice(5, 7))}.`, visits.filter((v) => v.day === day))),
    byHour,
    lengths: LENGTHS.map(([label, max], i) => point(label, visits.filter((v) => v.seconds < max && v.seconds >= (LENGTHS[i - 1]?.[1] ?? 0)))),
    sources: group((v) => v.source),
    devices: group((v) => v.device),
    countries: group((v) => land(v.country)),
    pages: pages.map((p): Row => ({ name: pageName(p.page), count: p._sum.views ?? 0, seconds: average(p._sum.seconds ?? 0, p._sum.views ?? 0) })).sort((a, b) => b.count - a.count),
    last: visits.slice(0, 50).map((v) => ({ id: v.id, at: v.at, source: v.source, entry: pageName(v.entry), pages: v.pages, seconds: v.seconds, device: v.device, country: land(v.country) })),
  };
}
