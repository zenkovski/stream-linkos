import { ChevronDown, Crown, ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AutoRefresh } from "@/components/auto-refresh";
import { ForgetPerson } from "@/components/forget-person";
import { BoarVote } from "@/components/boar-vote";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { badgesOf, type Badge as Medal } from "@/lib/badges";
import { firstSender, listBoars, listSent, SORTS, type Boar, type Sent, type Sort } from "@/lib/boars";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { readVoter } from "@/lib/voter";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BoarsPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const q = await searchParams;
  const sort = (typeof q.sort === "string" && Object.hasOwn(SORTS, q.sort) ? q.sort : "messages") as Sort;
  const channel = await db.channel.findUnique({ where: { slug } });
  if (!channel) notFound();

  const at = new Date().getTime();
  const admin = await isAdmin();
  const voter = await readVoter();
  const [everybody, mine, top, sent, first] = await Promise.all([
    listBoars(channel.id, sort),
    voter ? db.boarVote.findUnique({ where: { channelId_voterKey: { channelId: channel.id, voterKey: `web:${voter}` } } }) : null,
    db.boarVote.groupBy({ by: ["userKey"], where: { channelId: channel.id }, _count: { _all: true }, orderBy: { _count: { userKey: "desc" } }, take: 2 }),
    listSent(channel.id),
    firstSender(channel.id),
  ]);
  const boars = everybody.slice(0, 100);
  const badges = badgesOf(everybody, sent, first);
  const tie = top.length > 1 && top[0]._count._all === top[1]._count._all;
  const winner = top[0] && !tie ? await db.message.findFirst({ where: { channelId: channel.id, userKey: top[0].userKey }, select: { username: true } }) : null;

  const pick = (current: string, options: Record<string, string>, href: (k: string) => string, label: string) => (
    <div role="group" aria-label={label} className="seg glass">
      {Object.entries(options).map(([k, text]) => (
        <Link key={k} href={href(k)} replace aria-current={k === current ? "true" : undefined} className={buttonVariants({ variant: k === current ? "default" : "ghost" })}>
          <span className="max-sm:sr-only">Nejvíc</span>
          <span className="max-sm:first-letter:uppercase max-sm:inline-block">{text.replace("Nejvíc ", "")}</span>
        </Link>
      ))}
    </div>
  );
  // A phone shows only the column that sorts the table.
  const head = (key: Sort) => `px-3 py-2 text-right font-medium ${key === sort ? "" : "hidden sm:table-cell"}`;
  const num = (key: Sort) => `px-3 py-3 text-right tabular-nums ${key === sort ? "font-semibold text-foreground" : "hidden text-muted-foreground sm:table-cell"}`;

  return (
    <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
      <AutoRefresh at={at} />
      <h1 className="pb-5 text-4xl font-semibold sm:text-5xl tracking-tight text-balance">
        {winner ? <>Divočák streamu: <span className="text-primary">{winner.username}</span></> : tie ? "O divočáka streamu je remíza" : "Kdo je divočák streamu?"}
      </h1>
      <div className="mb-3 flex flex-wrap justify-between gap-2">
        {pick(sort, SORTS, (k) => `?sort=${k}`, "Seřadit")}
        <p className="self-center text-sm text-muted-foreground">Od začátku streamu, nejdéle 24 hodin</p>
      </div>
      {boars.length === 0 ? (
        <p className="py-20 text-center text-muted-foreground">Zatím tu nikdo není. Lidé se objeví, až pojede stream.</p>
      ) : (
        <>
        <Podium boars={boars.slice(0, 3)} sort={sort} />
        <div className="relative overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full text-left">
            <thead className="border-b text-sm text-muted-foreground">
              <tr>
                <th className="w-14 px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">Divočák</th>
                <th className={head("messages")}>Zprávy</th>
                <th className={head("repeats")}>Opakované</th>
                <th className={head("emotes")}>Emoji</th>
                <th className={head("votes")}>Hlasy</th>
                <th className="px-3 py-2"><span className="sr-only">Hlasování</span></th>
              </tr>
            </thead>
            <tbody>
              {boars.map((b, i) => (
                <tr key={b.userKey} className="border-b last:border-0 hover:bg-muted/50">
                  <td className={`px-3 py-3 text-lg font-bold tabular-nums ${i === 0 ? "text-primary" : "text-muted-foreground"}`}>{i + 1}</td>
                  <td className="px-3 py-3">
                    <details className="group">
                      <summary className="flex w-fit cursor-pointer list-none items-center gap-1 font-medium hover:underline [&::-webkit-details-marker]:hidden">
                        {b.username} <ChevronDown aria-hidden className="size-4 text-muted-foreground group-open:rotate-180" />
                      </summary>
                      <Person name={b.username} messages={b.messages} repeats={b.repeats} emotes={b.emotes} sent={sent.get(b.userKey) ?? []} />
                    </details>
                    <Medals list={badges.get(b.userKey)} />
                    <span aria-hidden className="mt-1.5 block h-1.5 max-w-80 rounded-full bg-muted">
                      <span className={`block h-full rounded-full ${i === 0 ? "bg-primary" : "bg-primary/45"}`} style={{ width: `${(100 * b[sort]) / Math.max(1, boars[0][sort])}%` }} />
                    </span>
                  </td>
                  <td className={num("messages")}>{b.messages}</td>
                  <td className={num("repeats")}>{b.repeats}</td>
                  <td className={num("emotes")}>{b.emotes}</td>
                  <td className={num("votes")}>{b.votes}</td>
                  <td className="px-3 py-3 text-right"><BoarVote slug={slug} username={b.userKey} mine={mine?.userKey === b.userKey} />{admin && <ForgetPerson slug={slug} user={b.userKey} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
      <p className="mt-3 text-sm text-muted-foreground">Text zpráv neukládáme, jen počty. V chatu jde hlasovat takhle: !divocak jmeno. Kdo napíše !nesleduj, toho appka smaže a dál nesleduje.</p>
    </main>
  );
}

function Medals({ list }: { list?: Medal[] }) {
  return list && <span className="mt-1.5 flex flex-wrap gap-1">{list.map((m) => <Badge key={m.name} variant="outline" title={m.why} className="border-primary/50 text-primary">{m.name}</Badge>)}</span>;
}

/** What we may show about one person. Kick does not let us make a public log of the chat, so there is no text of messages. */
function Person({ name, messages, repeats, emotes, sent }: { name: string; messages: number; repeats: number; emotes: number; sent: Sent[] }) {
  return (
    <div className="mt-2 mb-3 space-y-2 text-sm">
      <p className="text-muted-foreground">{messages} zpráv, {repeats} opakovaných, {emotes} emoji</p>
      {sent.length ? (
        <ul className="space-y-1">
          {sent.slice(0, 10).map((l) => (
            <li key={l.number}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="line-clamp-1 break-all hover:underline">
                <strong className="tabular-nums">{l.number}</strong> {l.title ?? new URL(l.url).hostname}
              </a>
            </li>
          ))}
          {sent.length > 10 && <li className="text-muted-foreground">a další {sent.length - 10}</li>}
        </ul>
      ) : (
        <p className="text-muted-foreground">Zatím bez odkazu.</p>
      )}
      <a href={`https://kick.com/${encodeURIComponent(name)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
        Profil na Kicku <ExternalLink aria-hidden className="size-3.5" />
      </a>
    </div>
  );
}

const PLACES = [
  { order: "order-2", height: "h-44", style: "bg-primary text-primary-foreground" },
  { order: "order-1", height: "h-32", style: "glass" },
  { order: "order-3", height: "h-24", style: "glass" },
];

function Podium({ boars, sort }: { boars: Boar[]; sort: Sort }) {
  if (boars.length < 3) return null;
  return (
    <ol className="mx-auto my-8 flex max-w-3xl items-end gap-2 sm:gap-3">
      {boars.map((b, i) => (
        <li key={b.userKey} className={`min-w-0 flex-1 text-center ${PLACES[i].order}`}>
          {i === 0 && <Crown aria-hidden className="mx-auto mb-1 size-8 text-primary" />}
          <p className="truncate pb-2 text-sm font-semibold sm:text-lg">{b.username}</p>
          <div className={`flex flex-col items-center justify-center rounded-2xl ${PLACES[i].height} ${PLACES[i].style}`}>
            <span className="text-4xl font-extrabold tabular-nums sm:text-5xl">{b[sort]}</span>
            <span className="text-sm">{UNITS[sort]}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

const UNITS: Record<Sort, string> = { messages: "zpráv", repeats: "opakovaných", emotes: "emoji", votes: "hlasů" };
