import Link from "next/link";
import { VisitsChart } from "@/components/visits-chart";
import { time, type Point } from "@/lib/format";
import { RANGES, report, type Row } from "@/lib/site-report";
import { DIRECT } from "@/lib/site-stats";

const CARD = "rounded-2xl border bg-card p-5";
const H3 = "font-heading text-lg font-semibold";
const NOTE = "mt-1 text-sm text-muted-foreground";

function Tile({ name, value, change, than }: { name: string; value: string; change?: number | null; than?: string }) {
  return (
    <div className={CARD}>
      <p className="text-sm text-muted-foreground">{name}</p>
      <p className="mt-1 text-2xl font-semibold whitespace-nowrap sm:text-3xl">{value}</p>
      {change != null && Number.isFinite(change) && <p className="mt-1 text-sm text-muted-foreground">{change >= 0 ? "▲ +" : "▼ −"}{Math.abs(Math.round(change * 100))} % proti {than}</p>}
    </div>
  );
}

/** A table with a bar behind each name. The length of the bar is the count. */
function Bars({ title, note, rows, head, max = 8 }: { title: string; note?: string; rows: Row[]; head: string; max?: number }) {
  const top = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className={CARD}>
      <h3 className={H3}>{title}</h3>
      {note && <p className={NOTE}>{note}</p>}
      <table className="mt-3 w-full table-fixed text-sm">
        <thead className="text-left text-muted-foreground">
          <tr>
            <th className="pb-2 font-normal"><span className="sr-only">Název</span></th>
            <th className="w-20 pb-2 text-right font-normal">{head}</th>
            <th className="w-28 pb-2 text-right font-normal">Průměrný čas</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, max).map((r) => (
            <tr key={r.name} className="group">
              <td className="py-1.5 pr-2">
                <span className="block truncate" title={r.name}>{r.name}</span>
                <span className="mt-1 block h-1.5 rounded-r-[4px] bg-primary group-hover:opacity-75" style={{ width: `${(r.count / top) * 100}%` }} />
              </td>
              <td className="text-right font-semibold tabular-nums">{r.count}</td>
              <td className="text-right text-muted-foreground tabular-nums">{time(r.seconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="text-sm text-muted-foreground">Zatím nic.</p>}
      {rows.length > max && <p className="mt-2 text-sm text-muted-foreground">a další ({rows.length - max})</p>}
    </section>
  );
}

/** Columns with a small window on hover or focus. */
function Columns({ title, points, labels }: { title: string; points: Point[]; labels: (i: number) => boolean }) {
  const top = Math.max(1, ...points.map((p) => p.visits));
  return (
    <section className={CARD}>
      <h3 className={H3}>{title}</h3>
      <div className="mt-8 flex h-36 items-stretch gap-0.5 border-b">
        {points.map((p, i) => (
          <div key={p.label} tabIndex={0} aria-label={`${p.label}: návštěv ${p.visits}`} className="group relative flex flex-1 items-end justify-center outline-none">
            <span className="w-full max-w-6 rounded-t-[4px] bg-primary group-hover:opacity-75 group-focus-visible:opacity-75" style={{ height: `${(p.visits / top) * 100}%` }} />
            <span className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-lg border bg-popover px-2.5 py-1.5 text-sm whitespace-nowrap shadow-lg group-hover:block group-focus-visible:block ${i < points.length / 4 ? "left-0" : i >= points.length * 0.75 ? "right-0" : ""}`}>
              <strong>{p.visits}</strong> <span className="text-muted-foreground">{p.label}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-0.5 text-xs text-muted-foreground" aria-hidden>
        {points.map((p, i) => <span key={p.label} className="flex flex-1 justify-center whitespace-nowrap"><span className="w-0 overflow-visible"><span className="block w-max -translate-x-1/2">{labels(i) && p.label}</span></span></span>)}
      </div>
    </section>
  );
}

const when = (d: Date) => d.toLocaleString("cs-CZ", { timeZone: "Europe/Prague", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });

/** For the admin: who came, from where and for how long. */
export async function SiteStats({ range }: { range: number }) {
  const r = await report(range);
  const change = (now: number, before?: number) => (before ? now / before - 1 : null);
  const than = range === 1 ? "včerejšku" : `předchozím ${range} dnům`;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="seg glass">
          {RANGES.map(([n, name]) => (
            <Link key={n} href={`/sprava?dni=${n}`} scroll={false} aria-current={n === range ? "true" : undefined} className={`px-4 py-2 text-sm font-semibold ${n === range ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>{name}</Link>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">{r.since ? `Měříme od ${when(r.since)}. ` : "Zatím nikdo nepřišel. "}Tvoje návštěvy se nepočítají.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile name="Teď na webu" value={String(r.online)} />
        <Tile name="Návštěvy" value={r.now.visits.toLocaleString("cs-CZ")} change={change(r.now.visits, r.before?.visits)} than={than} />
        <Tile name="Průměrný čas" value={time(r.now.seconds)} change={change(r.now.seconds, r.before?.seconds)} than={than} />
        <Tile name="Stránek na návštěvu" value={r.now.pages.toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} change={change(r.now.pages, r.before?.pages)} than={than} />
      </div>

      <section className={CARD}>
        <h3 className={`${H3} mb-6`}>{range === 1 ? "Návštěvy dnes po hodinách" : "Návštěvy po dnech"}</h3>
        <VisitsChart points={r.line} title={range === 1 ? "Návštěvy po hodinách" : "Návštěvy po dnech"} />
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Bars title="Odkud přišli" note={`„${DIRECT}“ znamená napsanou adresu, záložku nebo aplikaci, která zdroj neřekne (třeba Discord). Přesně to poznáš, když za odkaz přidáš ?od=discord`} rows={r.sources} head="Návštěvy" />
        <Bars title="Co si otevřeli" rows={r.pages} head="Otevření" max={10} />
        <Columns title="Jak dlouho zůstali" points={r.lengths} labels={() => true} />
        {range > 1 && <Columns title="V kolik hodin chodí" points={r.byHour} labels={(i) => i % 6 === 0} />}
        <Bars title="Zařízení" rows={r.devices} head="Návštěvy" />
        <Bars title="Země" rows={r.countries} head="Návštěvy" />
      </div>

      <section className={CARD}>
        <h3 className={H3}>Poslední návštěvy</h3>
        <div className="mt-3 max-h-[28rem] overflow-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr>{["Kdy", "Odkud", "První stránka", "Stránek", "Jak dlouho", "Zařízení", "Země"].map((h) => <th key={h} className="border-b py-2 pr-4 font-normal">{h}</th>)}</tr>
            </thead>
            <tbody>
              {r.last.map((v) => (
                <tr key={v.id} className="border-b last:border-0">
                  <td className="py-2 pr-4 whitespace-nowrap tabular-nums">{when(v.at)}</td>
                  <td className="max-w-48 truncate py-2 pr-4 font-semibold">{v.source}</td>
                  <td className="py-2 pr-4">{v.entry}</td>
                  <td className="py-2 pr-4 tabular-nums">{v.pages}</td>
                  <td className="py-2 pr-4 font-semibold whitespace-nowrap tabular-nums">{time(v.seconds)}</td>
                  <td className="py-2 pr-4">{v.device}</td>
                  <td className="py-2 pr-4">{v.country}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!r.last.length && <p className="py-3 text-sm text-muted-foreground">Zatím nic.</p>}
        </div>
      </section>
    </div>
  );
}
